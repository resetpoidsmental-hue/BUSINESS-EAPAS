import { NextRequest, NextResponse } from "next/server";
import { reporterErreur, estErreurAttendue } from "@/lib/error-reporting";

/**
 * Reçoit les erreurs remontées par le navigateur (voir global-error.tsx) et les
 * transmet au suivi d'erreurs. L'anti-spam de reporterErreur limite déjà les
 * alertes Telegram ; on tronque les champs pour éviter tout abus du canal.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const message = typeof data.message === "string" ? data.message.slice(0, 300) : "";
  if (!message) return NextResponse.json({ ok: false }, { status: 400 });

  const erreur = new Error(message);
  if (typeof data.digest === "string") (erreur as { digest?: string }).digest = data.digest;
  if (estErreurAttendue(erreur)) return NextResponse.json({ ok: true });

  const path = typeof data.path === "string" ? data.path.slice(0, 200) : undefined;
  await reporterErreur(erreur, { path, source: "client" });

  return NextResponse.json({ ok: true });
}
