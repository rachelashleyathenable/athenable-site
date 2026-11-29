import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { syncClientApp } from "@/lib/drive-sync";

// Déclenchement manuel d'une synchro Drive (bouton "Synchroniser maintenant"
// du badge flottant). La synchro automatique passe par /api/cron/drive-sync.
export const maxDuration = 60;

export async function POST(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { app?: string };
  if (!body.app) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const result = await syncClientApp(slug, body.app);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
