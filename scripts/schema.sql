create table if not exists leads (
  id serial primary key,
  prenom text not null,
  email text not null,
  pillar text,
  maturity text,
  role text,
  besoin text,
  created_at timestamptz not null default now()
);

create table if not exists contact_messages (
  id serial primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists seo_keywords (
  id serial primary key,
  keyword text not null unique,
  source text not null default 'manual',
  is_priority boolean not null default false,
  last_article_generated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists seo_gsc_metrics (
  id serial primary key,
  keyword_id integer references seo_keywords(id),
  query text not null,
  page_url text,
  metric_date date not null,
  clicks integer not null default 0,
  impressions integer not null default 0,
  ctr numeric,
  position numeric,
  synced_at timestamptz not null default now(),
  unique (query, page_url, metric_date)
);

create table if not exists seo_activity_log (
  id serial primary key,
  action_type text not null,
  summary text not null,
  detail jsonb,
  status text not null default 'success',
  related_keyword_id integer references seo_keywords(id),
  related_sanity_doc_id text,
  created_at timestamptz not null default now()
);

-- Stockage clé-valeur partagé des espaces clients "Athenable pour entreprise".
-- Remplace le window.storage du runtime des artéfacts Claude ; une entrée par
-- (client_slug, skey). Voir src/app/api/client/storage/route.ts.
create table if not exists client_kv (
  client_slug text not null,
  skey text not null,
  svalue text not null,
  updated_at timestamptz not null default now(),
  primary key (client_slug, skey)
);

-- Veille financement automatique (src/lib/veille/run.ts, créée aussi à la volée).
create table if not exists veille_financement (
  client_slug text not null,
  id text not null,
  data jsonb not null,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (client_slug, id)
);

create table if not exists veille_runs (
  id serial primary key,
  client_slug text not null,
  status text not null,
  found integer not null default 0,
  detail text,
  created_at timestamptz not null default now()
);

-- Veille concurrentielle : concurrents, partenaires et clients potentiels
-- suivis par client (src/lib/veille/acteurs.ts, créée aussi à la volée).
-- Alimentée par scripts/seed-acteurs.mjs ou à la demande par l'outil MCP
-- fiche_acteur (qui résume une url et enregistre la fiche).
create table if not exists veille_acteurs (
  client_slug text not null,
  id text not null,
  type text not null,
  data jsonb not null,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (client_slug, id)
);

-- Base de données générique façon Firestore (collections/documents), pour
-- réhéberger des artéfacts Claude dont le runtime dépend de window.claude.use("db")
-- (collections, orderBy/limit, onSnapshot) plutôt que du simple window.storage
-- clé-valeur de client_kv. "app" namespace par outil (ex: "minova-business-plan")
-- pour que plusieurs outils du même client ne se marchent pas dessus.
-- Voir src/lib/clientdb/db.ts et src/app/api/client/db/route.ts.
create table if not exists client_docs (
  client_slug text not null,
  app text not null,
  collection text not null,
  doc_id text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (client_slug, app, collection, doc_id)
);

-- Images/fichiers uploadés depuis un artéfact réhébergé (équivalent de
-- window.claude.use("assets")). Stockage en base64 (pas de service de blob
-- configuré) ; servi via /_blob/[id] (chemin en dur attendu par l'artéfact).
create table if not exists client_assets (
  id text primary key,
  client_slug text not null,
  app text not null,
  mime text not null,
  filename text,
  data_base64 text not null,
  created_at timestamptz not null default now()
);

-- Jeton OAuth Google par client (un seul compte Google couvre les 3 outils
-- Minova). access_token/refresh_token chiffrés au repos (src/lib/oauth-crypto.ts).
-- Voir src/lib/google-oauth.ts.
create table if not exists client_oauth_tokens (
  client_slug text not null,
  provider text not null,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  scope text not null,
  connected_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (client_slug, provider)
);

-- État de la synchronisation Google Drive par (client, outil) : dossier Drive
-- associé et résultat de la dernière synchro. Voir src/lib/drive-sync.ts.
create table if not exists client_drive_sync (
  client_slug text not null,
  app text not null,
  folder_id text,
  last_synced_at timestamptz,
  last_status text,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (client_slug, app)
);

-- Correspondance entre une ressource locale (collection de documents ou
-- fichier uploadé) et le fichier Google Drive déjà créé pour elle, pour mettre
-- à jour au lieu de dupliquer à chaque synchro.
create table if not exists client_drive_files (
  client_slug text not null,
  app text not null,
  ref_key text not null,
  drive_file_id text not null,
  updated_at timestamptz not null default now(),
  primary key (client_slug, app, ref_key)
);

-- Demande de compte "Athenable pour entreprise" (MedTech Innovation Suite),
-- page /entreprise/creer-un-compte. Athenable crée le compte manuellement
-- après l'appel Calendly et le paiement (cf. CLIENT_<SLUG>_CODE existant).
create table if not exists medtech_signup_requests (
  id serial primary key,
  name text not null,
  company text not null,
  email text not null,
  created_at timestamptz not null default now()
);
