import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireActionAuth } from "@/lib/auth";
import { getDb, recommendations, reportRuns, statusItems } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ clientId: string }> }) {
  const denied = requireActionAuth(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 500);
  const { clientId } = await params;
  const runs = await db
    .select()
    .from(reportRuns)
    .where(eq(reportRuns.clientId, clientId))
    .orderBy(desc(reportRuns.createdAt))
    .limit(10);
  const runIds = new Set(runs.map((run) => run.id));
  const [items, recs] = await Promise.all([
    db.select().from(statusItems).where(eq(statusItems.clientId, clientId)).limit(1000),
    db.select().from(recommendations).where(eq(recommendations.clientId, clientId)).limit(200),
  ]);

  return jsonOk({
    ok: true,
    clientId,
    reportRuns: runs,
    statusItems: items.filter((item) => runIds.has(item.reportRunId)),
    completedItems: items.filter((item) => item.section === "ITEMS COMPLETED").slice(0, 50),
    radarItems: items.filter((item) => item.section === "ITEMS TO KEEP ON RADAR").slice(0, 50),
    recommendations: recs.slice(0, 50),
  });
}
