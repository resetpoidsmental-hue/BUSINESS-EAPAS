import { headers } from "next/headers";
import { prisma } from "@/lib/db";

// Au-delà de MAX_ECHECS échecs dans une fenêtre de FENETRE_MS, l'IP est bloquée
// pendant BLOCAGE_MS. Valeurs volontairement prudentes : assez pour casser une
// attaque automatisée, assez larges pour ne pas gêner un coach qui se trompe.
const MAX_ECHECS = 5;
const FENETRE_MS = 15 * 60 * 1000;
const BLOCAGE_MS = 15 * 60 * 1000;

/** IP source de la requête, derrière le reverse proxy (Caddy/Traefik). */
export async function adresseIp(): Promise<string> {
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return h.get("x-real-ip")?.trim() || "inconnue";
}

/**
 * Toutes les fonctions échouent "en mode ouvert" : si la base de données est
 * indisponible, on n'empêche jamais une connexion légitime à cause du throttle
 * (une panne du compteur ne doit pas verrouiller le coach hors de son app).
 */
export async function estBloque(ip: string): Promise<{ bloque: boolean; minutesRestantes: number }> {
  try {
    const rec = await prisma.loginAttempt.findUnique({ where: { ip } });
    if (!rec || !rec.bloqueJusqua) return { bloque: false, minutesRestantes: 0 };
    const restant = rec.bloqueJusqua.getTime() - Date.now();
    if (restant <= 0) return { bloque: false, minutesRestantes: 0 };
    return { bloque: true, minutesRestantes: Math.ceil(restant / 60000) };
  } catch (e) {
    console.error("Throttle connexion (estBloque):", e);
    return { bloque: false, minutesRestantes: 0 };
  }
}

export async function enregistrerEchec(ip: string): Promise<void> {
  try {
    const now = new Date();
    const rec = await prisma.loginAttempt.findUnique({ where: { ip } });
    if (!rec) {
      await prisma.loginAttempt.create({ data: { ip, echecs: 1, fenetreDebut: now } });
      return;
    }
    const fenetreExpiree = now.getTime() - rec.fenetreDebut.getTime() > FENETRE_MS;
    const echecs = fenetreExpiree ? 1 : rec.echecs + 1;
    const fenetreDebut = fenetreExpiree ? now : rec.fenetreDebut;
    const bloqueJusqua = echecs >= MAX_ECHECS ? new Date(now.getTime() + BLOCAGE_MS) : null;
    await prisma.loginAttempt.update({ where: { ip }, data: { echecs, fenetreDebut, bloqueJusqua } });
  } catch (e) {
    console.error("Throttle connexion (enregistrerEchec):", e);
  }
}

/** À appeler après une connexion réussie : efface le compteur pour cette IP. */
export async function reinitialiser(ip: string): Promise<void> {
  try {
    await prisma.loginAttempt.deleteMany({ where: { ip } });
  } catch (e) {
    console.error("Throttle connexion (reinitialiser):", e);
  }
}
