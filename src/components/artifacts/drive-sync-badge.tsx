"use client";

import { useCallback, useEffect, useState } from "react";

// Badge flottant au-dessus de l'artéfact (hors iframe : on ne touche jamais au
// HTML/CSS de l'outil lui-même) permettant de connecter puis synchroniser les
// documents/fichiers de l'outil vers un dossier Google Drive dédié — une
// sauvegarde que la cliente peut consulter même si l'espace du site venait à
// être limité. Synchro automatique quotidienne (voir vercel.json /
// /api/cron/drive-sync) + déclenchement manuel ici.

type Status = {
  connected: boolean;
  lastSyncedAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
};

function formatRelative(iso: string | null): string {
  if (!iso) return "jamais";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}

export default function DriveSyncBadge({ app }: { app: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(() => {
    fetch(`/api/client/drive/status?app=${encodeURIComponent(app)}`)
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  }, [app]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function syncNow() {
    setSyncing(true);
    fetch("/api/client/drive/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ app }),
    })
      .then(() => refresh())
      .finally(() => setSyncing(false));
  }

  if (!status) return null;

  return (
    <div style={{ position: "fixed", right: 12, bottom: 12, zIndex: 2147483647, fontFamily: "system-ui, sans-serif" }}>
      {open ? (
        <div style={{ width: 256, borderRadius: 12, border: "1px solid #e2e8f0", background: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.15)", padding: 12, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontWeight: 600, color: "#0f172a" }}>Google</span>
            <button onClick={() => setOpen(false)} aria-label="Fermer" style={{ border: 0, background: "none", color: "#94a3b8", cursor: "pointer", fontSize: 14 }}>
              ✕
            </button>
          </div>
          {status.connected ? (
            <>
              <p style={{ color: "#475569", margin: 0 }}>
                Connecté · dernière synchro Drive : {formatRelative(status.lastSyncedAt)}
                {status.lastStatus === "error" ? " (erreur, réessaiera automatiquement)" : ""}
              </p>
              <p style={{ color: "#475569", margin: "8px 0 0" }}>L&apos;assistant peut aussi consulter tes emails (lecture seule) pour répondre à tes questions.</p>
              <button
                onClick={syncNow}
                disabled={syncing}
                style={{ marginTop: 8, width: "100%", borderRadius: 8, background: "#2563eb", color: "#fff", border: 0, padding: "6px 0", fontSize: 13, cursor: syncing ? "default" : "pointer", opacity: syncing ? 0.6 : 1 }}
              >
                {syncing ? "Synchronisation…" : "Synchroniser maintenant"}
              </button>
            </>
          ) : (
            <>
              <p style={{ color: "#475569", margin: 0 }}>
                Sauvegarde automatique (chaque nuit) des documents et fichiers vers ton Google Drive, et permet à
                l&apos;assistant de consulter tes emails (lecture seule) pour répondre à tes questions.
              </p>
              <a
                href="/api/client/oauth/google/start"
                style={{ marginTop: 8, display: "block", width: "100%", textAlign: "center", borderRadius: 8, background: "#2563eb", color: "#fff", padding: "6px 0", fontSize: 13, textDecoration: "none" }}
              >
                Connecter Google
              </a>
            </>
          )}
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          title="Google Drive"
          aria-label="Google Drive"
          style={{ width: 40, height: 40, borderRadius: "50%", background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.12)", fontSize: 16, cursor: "pointer" }}
        >
          {status.connected ? "✓" : "⚠"}
        </button>
      )}
    </div>
  );
}
