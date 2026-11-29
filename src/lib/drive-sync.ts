import { Readable } from "node:stream";
import type { drive_v3 } from "googleapis";
import { sql } from "@/lib/db";
import { getClientBySlug, getClientArtifact } from "@/lib/clients";
import { getDriveClientForSlug } from "@/lib/google-oauth";

// Synchronise les documents (client_docs) et fichiers (client_assets) d'un
// outil Minova vers un dossier dédié du Google Drive de la cliente —
// sauvegarde/archive, pas un remplacement du stockage du site. Les documents
// sont exportés en JSON (un fichier par collection, mis à jour à chaque
// synchro) ; les fichiers uploadés sont copiés une seule fois (jamais modifiés
// après upload côté outil, donc pas besoin de les remettre à jour).

let tablesReady = false;
async function ensureTables() {
  if (tablesReady) return;
  await sql`
    create table if not exists client_drive_sync (
      client_slug text not null,
      app text not null,
      folder_id text,
      last_synced_at timestamptz,
      last_status text,
      last_error text,
      updated_at timestamptz not null default now(),
      primary key (client_slug, app)
    )
  `;
  await sql`
    create table if not exists client_drive_files (
      client_slug text not null,
      app text not null,
      ref_key text not null,
      drive_file_id text not null,
      updated_at timestamptz not null default now(),
      primary key (client_slug, app, ref_key)
    )
  `;
  tablesReady = true;
}

function folderName(slug: string, app: string): string {
  const client = getClientBySlug(slug);
  const artifact = getClientArtifact(slug, app);
  return `Athenable — ${client?.name ?? slug} — ${artifact?.title ?? app}`;
}

async function getCachedFileId(slug: string, app: string, refKey: string): Promise<string | null> {
  const rows = (await sql`
    select drive_file_id from client_drive_files
    where client_slug = ${slug} and app = ${app} and ref_key = ${refKey}
  `) as { drive_file_id: string }[];
  return rows[0]?.drive_file_id ?? null;
}

async function setCachedFileId(slug: string, app: string, refKey: string, fileId: string): Promise<void> {
  await sql`
    insert into client_drive_files (client_slug, app, ref_key, drive_file_id)
    values (${slug}, ${app}, ${refKey}, ${fileId})
    on conflict (client_slug, app, ref_key) do update set drive_file_id = excluded.drive_file_id, updated_at = now()
  `;
}

async function ensureFolder(drive: drive_v3.Drive, slug: string, app: string): Promise<string> {
  const cached = (await sql`
    select folder_id from client_drive_sync where client_slug = ${slug} and app = ${app}
  `) as { folder_id: string | null }[];
  const cachedId = cached[0]?.folder_id;

  if (cachedId) {
    try {
      const res = await drive.files.get({ fileId: cachedId, fields: "id,trashed" });
      if (res.data.id && !res.data.trashed) return res.data.id;
    } catch {
      // dossier supprimé/inaccessible : on en recrée un plus bas
    }
  }

  const name = folderName(slug, app);
  const found = await drive.files.list({
    q: `name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id)",
    spaces: "drive",
  });
  const existingId = found.data.files?.[0]?.id;
  const folderId =
    existingId ??
    (
      await drive.files.create({
        requestBody: { name, mimeType: "application/vnd.google-apps.folder" },
        fields: "id",
      })
    ).data.id;

  if (!folderId) throw new Error("drive_folder_create_failed");

  await sql`
    insert into client_drive_sync (client_slug, app, folder_id)
    values (${slug}, ${app}, ${folderId})
    on conflict (client_slug, app) do update set folder_id = excluded.folder_id, updated_at = now()
  `;
  return folderId;
}

async function upsertDriveFile(
  drive: drive_v3.Drive,
  slug: string,
  app: string,
  refKey: string,
  folderId: string,
  name: string,
  mimeType: string,
  body: Buffer,
): Promise<void> {
  const media = { mimeType, body: Readable.from(body) };
  const existingId = await getCachedFileId(slug, app, refKey);
  if (existingId) {
    try {
      await drive.files.update({ fileId: existingId, media });
      return;
    } catch {
      // fichier supprimé côté Drive : on retombe sur une création plus bas
    }
  }
  const created = await drive.files.create({
    requestBody: { name, parents: [folderId] },
    media,
    fields: "id",
  });
  if (created.data.id) await setCachedFileId(slug, app, refKey, created.data.id);
}

async function syncDocs(drive: drive_v3.Drive, slug: string, app: string, folderId: string): Promise<number> {
  const rows = (await sql`
    select distinct collection from client_docs where client_slug = ${slug} and app = ${app}
  `) as { collection: string }[];

  let count = 0;
  for (const { collection } of rows) {
    const docs = (await sql`
      select doc_id, data, updated_at from client_docs
      where client_slug = ${slug} and app = ${app} and collection = ${collection}
    `) as { doc_id: string; data: unknown; updated_at: string }[];

    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), collection, docs: docs.map((d) => ({ id: d.doc_id, data: d.data, updatedAt: d.updated_at })) },
      null,
      2,
    );
    await upsertDriveFile(drive, slug, app, `doc:${collection}`, folderId, `${collection}.json`, "application/json", Buffer.from(payload, "utf8"));
    count++;
  }
  return count;
}

async function syncAssets(drive: drive_v3.Drive, slug: string, app: string, folderId: string): Promise<number> {
  const rows = (await sql`
    select id, mime, filename, data_base64 from client_assets
    where client_slug = ${slug} and app = ${app}
  `) as { id: string; mime: string; filename: string | null; data_base64: string }[];

  let count = 0;
  for (const asset of rows) {
    const refKey = `asset:${asset.id}`;
    if (await getCachedFileId(slug, app, refKey)) continue; // déjà synchronisé, jamais modifié après upload
    const name = asset.filename || asset.id;
    await upsertDriveFile(drive, slug, app, refKey, folderId, name, asset.mime, Buffer.from(asset.data_base64, "base64"));
    count++;
  }
  return count;
}

export type SyncResult = { ok: boolean; filesSynced?: number; error?: string };

export async function syncClientApp(slug: string, app: string): Promise<SyncResult> {
  await ensureTables();
  try {
    const drive = await getDriveClientForSlug(slug);
    if (!drive) return { ok: false, error: "not_connected" };

    const folderId = await ensureFolder(drive, slug, app);
    const docCount = await syncDocs(drive, slug, app, folderId);
    const assetCount = await syncAssets(drive, slug, app, folderId);

    await sql`
      update client_drive_sync
      set last_synced_at = now(), last_status = 'ok', last_error = null, updated_at = now()
      where client_slug = ${slug} and app = ${app}
    `;
    return { ok: true, filesSynced: docCount + assetCount };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await sql`
      insert into client_drive_sync (client_slug, app, last_status, last_error, updated_at)
      values (${slug}, ${app}, 'error', ${message}, now())
      on conflict (client_slug, app) do update set last_status = 'error', last_error = excluded.last_error, updated_at = now()
    `;
    return { ok: false, error: message };
  }
}

export async function getSyncStatus(slug: string, app: string) {
  await ensureTables();
  const rows = (await sql`
    select last_synced_at, last_status, last_error from client_drive_sync
    where client_slug = ${slug} and app = ${app}
  `) as { last_synced_at: string | null; last_status: string | null; last_error: string | null }[];
  return rows[0] ?? { last_synced_at: null, last_status: null, last_error: null };
}
