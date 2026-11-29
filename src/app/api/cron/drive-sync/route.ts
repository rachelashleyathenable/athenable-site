import { NextResponse } from "next/server";
import { CLIENTS } from "@/lib/clients";
import { isGoogleConnected } from "@/lib/google-oauth";
import { syncClientApp } from "@/lib/drive-sync";

// Lancé par Vercel Cron (voir vercel.json) : synchronise vers Google Drive
// tous les outils de tous les clients ayant connecté leur compte Google.
// Vercel envoie "Authorization: Bearer <CRON_SECRET>" ; tout autre appel est
// refusé. Pour lancer à la main :
//   curl -H "Authorization: Bearer <CRON_SECRET>" https://athenable.app/api/cron/drive-sync
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const results = [];
  for (const client of CLIENTS) {
    if (!(await isGoogleConnected(client.slug))) continue;
    for (const artifact of client.artifacts) {
      const result = await syncClientApp(client.slug, artifact.id);
      results.push({ slug: client.slug, app: artifact.id, ...result });
    }
  }
  return NextResponse.json({ ok: true, results });
}
