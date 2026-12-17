"use client";

import { useEffect } from "react";

/**
 * Dernier filet côté navigateur : si un écran casse complètement, on affiche un
 * message clair et on remonte l'erreur au serveur (qui la transmet à Sentry et/ou
 * Telegram). Doit rendre son propre <html>/<body> car il remplace la racine.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        path: typeof window !== "undefined" ? window.location.pathname : undefined,
      }),
    }).catch(() => {
      // Si même ce report échoue, on ne fait rien de plus : l'écran reste utilisable.
    });
  }, [error]);

  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "2rem", color: "#1a1a1a" }}>
        <div style={{ maxWidth: 480, margin: "10vh auto", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Une erreur est survenue</h1>
          <p style={{ color: "#555", marginBottom: "1.5rem" }}>
            Nous avons été prévenus. Vous pouvez recharger la page pour continuer.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: "#2a5ea8",
              color: "white",
              border: "none",
              padding: "0.6rem 1.25rem",
              borderRadius: 8,
              fontSize: "0.95rem",
              cursor: "pointer",
            }}
          >
            Recharger la page
          </button>
        </div>
      </body>
    </html>
  );
}
