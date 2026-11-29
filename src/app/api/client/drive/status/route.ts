import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { isGoogleConnected } from "@/lib/google-oauth";
import { getSyncStatus } from "@/lib/drive-sync";

// Statut de la synchronisation Google Drive pour l'outil courant, utilisé par
// le badge flottant affiché au-dessus de l'artéfact (voir drive-sync-badge.tsx).
export async function GET(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const app = new URL(request.url).searchParams.get("app");
  if (!app) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const connected = await isGoogleConnected(slug);
  const status = connected ? await getSyncStatus(slug, app) : null;

  return NextResponse.json({
    connected,
    lastSyncedAt: status?.last_synced_at ?? null,
    lastStatus: status?.last_status ?? null,
    lastError: status?.last_error ?? null,
  });
}
