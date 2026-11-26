import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";

// Sert les images uploadées par les artéfacts réhébergés (voir
// /api/client/assets). Chemin en dur ("/_blob/<id>") car c'est celui que les
// artéfacts Claude génèrent pour <img src>, impossible à changer sans réécrire
// tout le HTML. Le dossier s'appelle "%5Fblob" (underscore encodé) car Next.js
// traite un dossier préfixé par "_" comme privé et l'exclut du routage.

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await sql`
    create table if not exists client_assets (
      id text primary key,
      client_slug text not null,
      app text not null,
      mime text not null,
      filename text,
      data_base64 text not null,
      created_at timestamptz not null default now()
    )
  `;
  tableReady = true;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return new NextResponse(null, { status: 401 });

  await ensureTable();
  const rows = (await sql`
    select mime, data_base64 from client_assets
    where id = ${id} and client_slug = ${slug}
  `) as { mime: string; data_base64: string }[];

  if (!rows[0]) return new NextResponse(null, { status: 404 });

  const buf = Buffer.from(rows[0].data_base64, "base64");
  return new NextResponse(buf, {
    headers: {
      "content-type": rows[0].mime,
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
