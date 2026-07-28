const fs = require("node:fs");
const path = require("node:path");
const { neon } = require("@neondatabase/serverless");

function loadEnv(file = ".env.local") {
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(fs.readFileSync(file, "utf8").split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }));
}

async function main() {
  const env = { ...loadEnv(), ...process.env };
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = neon(env.DATABASE_URL);
  const source = fs.readFileSync(path.join(process.cwd(), "drizzle", "0001_status_artifacts.sql"), "utf8");
  for (const statement of source.split(";").map((value) => value.trim()).filter(Boolean)) {
    await sql.unsafe(statement);
  }
  console.log(JSON.stringify({ ok: true, migration: "0001_status_artifacts" }));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
