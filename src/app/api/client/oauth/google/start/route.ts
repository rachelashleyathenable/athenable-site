import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { buildGoogleAuthUrl } from "@/lib/google-oauth";

// Démarre la connexion Google (Drive — synchronisation des documents/fichiers
// Minova — et Gmail en lecture seule pour l'assistant IA, voir
// src/lib/google-oauth.ts). "state" = le jeton de session signé lui-même : le
// callback n'a pas besoin du cookie pour retrouver le client, et toute
// falsification est détectée par la même vérification que la session normale.
export async function GET() {
  const store = await cookies();
  const token = store.get(CLIENT_COOKIE)?.value;
  const slug = await verifySessionToken(token);
  if (!slug || !token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let url: string;
  try {
    url = buildGoogleAuthUrl(token);
  } catch {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }
  return NextResponse.redirect(url);
}
