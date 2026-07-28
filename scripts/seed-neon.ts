import { clients, getDb } from "../src/lib/db";

async function main() {
  const db = getDb();
  if (!db) throw new Error("DATABASE_URL is required");
  await db
    .insert(clients)
    .values({ name: "Sample Carrier", industry: "Trucking" })
    .onConflictDoNothing();
  console.log("Seeded Status Sheets sample client");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
