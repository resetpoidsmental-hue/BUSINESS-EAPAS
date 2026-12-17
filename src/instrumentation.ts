/**
 * Point d'entrée d'instrumentation de Next.js. `register` s'exécute une fois au
 * démarrage ; `onRequestError` est appelé par Next.js à chaque erreur serveur
 * (composant serveur, server action, route API). On se limite au runtime Node
 * (le suivi d'erreurs s'appuie sur des modules indisponibles côté Edge).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { initSuiviErreurs } = await import("@/lib/error-reporting");
  await initSuiviErreurs();
}

export async function onRequestError(
  err: unknown,
  request: { path?: string; method?: string },
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reporterErreur, estErreurAttendue } = await import("@/lib/error-reporting");
  if (estErreurAttendue(err)) return;
  await reporterErreur(err, { path: request?.path });
}
