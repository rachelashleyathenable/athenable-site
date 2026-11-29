import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";

// Équivalent de window.claude.use("assets") (méthode .upload) : stocke un
// fichier (image) en base64 (pas de service de blob configuré sur ce site) et
// renvoie un id. Servi ensuite via /_blob/[id] (chemin en dur attendu par les
// artéfacts réhébergés, ex: <img src="/_blob/<id>">).

const MAX_BYTES = 20 * 1024 * 1024; // aligné sur la limite annoncée par l'outil Design ("20 Mo maximum")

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

export async function POST(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const app = (form?.get("app") as string | null) || "default";
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  await ensureTable();
  const buf = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomUUID();
  await sql`
    insert into client_assets (id, client_slug, app, mime, filename, data_base64)
    values (${id}, ${slug}, ${app}, ${file.type || "application/octet-stream"}, ${file.name || null}, ${buf.toString("base64")})
  `;
  return NextResponse.json({ id });
}
