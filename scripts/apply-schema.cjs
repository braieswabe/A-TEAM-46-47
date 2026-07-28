const fs = require("node:fs");
const { neon } = require("@neondatabase/serverless");

function loadEnv(path = ".env.local") {
  const env = {};
  if (!fs.existsSync(path)) return env;
  for (const line of fs.readFileSync(path, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    env[line.slice(0, i)] = line.slice(i + 1);
  }
  return env;
}

async function main() {
  const env = { ...process.env, ...loadEnv() };
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = neon(env.DATABASE_URL);
  const ddl = [
    `create extension if not exists pgcrypto`,
    `create table if not exists clients (
      id uuid primary key default gen_random_uuid(),
      name text not null unique,
      industry text,
      notes text,
      created_at timestamp default now(),
      updated_at timestamp default now()
    )`,
    `create table if not exists report_runs (
      id uuid primary key default gen_random_uuid(),
      client_id uuid not null,
      client_name text not null,
      report_date text not null,
      period_start text not null,
      period_end text not null,
      status text not null default 'created',
      request jsonb default '{}'::jsonb,
      source_counts jsonb default '{}'::jsonb,
      evidence_summary jsonb default '{}'::jsonb,
      created_at timestamp default now(),
      updated_at timestamp default now()
    )`,
    `create table if not exists source_documents (
      id uuid primary key default gen_random_uuid(),
      report_run_id uuid not null,
      source_type text not null,
      external_id text,
      title text not null,
      url text,
      author text,
      source_date text,
      content text,
      metadata jsonb default '{}'::jsonb,
      created_at timestamp default now()
    )`,
    `create table if not exists status_items (
      id uuid primary key default gen_random_uuid(),
      report_run_id uuid not null,
      client_id uuid not null,
      section text not null,
      project text not null,
      due_date text,
      status text not null,
      notes text,
      source_ids jsonb default '[]'::jsonb,
      created_at timestamp default now()
    )`,
    `create table if not exists performance_snapshots (
      id uuid primary key default gen_random_uuid(),
      report_run_id uuid not null,
      client_id uuid not null,
      metric_name text not null,
      strategy text,
      campaign text,
      location text,
      product text,
      value text not null,
      period_start text,
      period_end text,
      metadata jsonb default '{}'::jsonb,
      created_at timestamp default now()
    )`,
    `create table if not exists recommendations (
      id uuid primary key default gen_random_uuid(),
      report_run_id uuid not null,
      client_id uuid not null,
      category text not null,
      summary text not null,
      rationale text,
      priority text default 'medium',
      source_ids jsonb default '[]'::jsonb,
      created_at timestamp default now()
    )`,
    `create table if not exists generated_files (
      id uuid primary key default gen_random_uuid(),
      report_run_id uuid not null,
      file_name text not null,
      mime_type text not null,
      content_base64 text not null,
      size_bytes integer not null,
      created_at timestamp default now()
    )`,
    `create table if not exists refresh_runs (
      id uuid primary key default gen_random_uuid(),
      kind text not null,
      status text not null,
      detail jsonb default '{}'::jsonb,
      created_at timestamp default now()
    )`,
    `insert into clients (name, industry)
      values ('Sample Carrier', 'Trucking')
      on conflict (name) do nothing`,
  ];

  for (const query of ddl) await sql.unsafe(query);
  console.log(JSON.stringify({ ok: true, tables: 8, seededSampleClient: true }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
