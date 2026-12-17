import { telegramDisponible, envoyerMessageTelegram } from "@/lib/telegram";

/**
 * Suivi des erreurs applicatives, à deux niveaux, tous deux optionnels :
 * - Sentry si SENTRY_DSN est défini (tableau de bord d'erreurs complet) ;
 * - une alerte Telegram de repli (le canal déjà utilisé par l'app), limitée en
 *   fréquence pour ne pas inonder en cas de boucle d'erreurs.
 * Si rien n'est configuré, les erreurs restent simplement dans les logs : aucune
 * de ces briques n'est nécessaire au fonctionnement de l'application.
 */

type SentryModule = typeof import("@sentry/node");
let sentry: SentryModule | null = null;
let initialise = false;

export async function initSuiviErreurs(): Promise<void> {
  if (initialise) return;
  initialise = true;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const mod = await import("@sentry/node");
    mod.init({
      dsn,
      environment: process.env.NODE_ENV,
      // Suivi d'erreurs uniquement : pas de traces de performance (coût et volume).
      tracesSampleRate: 0,
    });
    sentry = mod;
  } catch (e) {
    console.error("Initialisation Sentry échouée:", e);
  }
}

/**
 * Erreurs normales du flux Next.js (redirection, 404) et rejet d'autorisation
 * attendu : à ne jamais remonter comme incidents, sous peine d'alertes en boucle.
 */
export function estErreurAttendue(erreur: unknown): boolean {
  if (!(erreur instanceof Error)) return false;
  const digest = (erreur as { digest?: string }).digest ?? "";
  if (
    digest.startsWith("NEXT_REDIRECT") ||
    digest.startsWith("NEXT_NOT_FOUND") ||
    digest.startsWith("NEXT_HTTP_ERROR_FALLBACK")
  ) {
    return true;
  }
  // Rejet d'une server action atteinte sans session (voir requireCoachSession).
  return erreur.message === "Non autorisé.";
}

const dernierEnvoiTelegram = new Map<string, number>();
const INTERVALLE_ALERTE_MS = 10 * 60 * 1000;

export async function reporterErreur(erreur: unknown, contexte?: Record<string, unknown>): Promise<void> {
  if (sentry) {
    try {
      sentry.captureException(erreur, contexte ? { extra: contexte } : undefined);
    } catch (e) {
      console.error("Envoi Sentry échoué:", e);
    }
  }

  try {
    if (!telegramDisponible()) return;
    const message = erreur instanceof Error ? erreur.message : String(erreur);
    // Anti-spam : au plus une alerte par signature d'erreur toutes les 10 minutes.
    const cle = message.slice(0, 120);
    const now = Date.now();
    if (now - (dernierEnvoiTelegram.get(cle) ?? 0) < INTERVALLE_ALERTE_MS) return;
    dernierEnvoiTelegram.set(cle, now);
    const chemin = typeof contexte?.path === "string" && contexte.path ? `\n${contexte.path}` : "";
    await envoyerMessageTelegram(`🐞 Erreur applicative${chemin}\n${message}`);
  } catch (e) {
    console.error("Alerte Telegram erreur échouée:", e);
  }
}
