import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/auth";
import { requireDashboardAuth } from "@/lib/dashboard-auth";
import { deliveryDrafts, generatedFiles, getDb, reportRuns } from "@/lib/db";

export async function GET(req: NextRequest) {
  const denied = requireDashboardAuth(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 503);
  const runs = await db.select().from(reportRuns).orderBy(desc(reportRuns.createdAt)).limit(100);
  const reports = await Promise.all(runs.map(async (run) => {
    const [files, drafts] = await Promise.all([
      db.select({
        id: generatedFiles.id,
        kind: generatedFiles.kind,
        fileName: generatedFiles.fileName,
        mimeType: generatedFiles.mimeType,
        sizeBytes: generatedFiles.sizeBytes,
        expiresAt: generatedFiles.expiresAt,
      }).from(generatedFiles).where(eq(generatedFiles.reportRunId, run.id)),
      db.select().from(deliveryDrafts).where(eq(deliveryDrafts.reportRunId, run.id)).orderBy(desc(deliveryDrafts.createdAt)).limit(1),
    ]);
    return {
      ...run,
      files: files.map((file) => ({
        ...file,
        expired: Boolean(file.expiresAt && file.expiresAt.getTime() <= Date.now()),
        downloadPath: file.kind === "xlsx"
          ? `/api/report-runs/${run.id}/download`
          : `/api/report-runs/${run.id}/files/${file.id}`,
        previewPath: file.kind === "png" ? `/api/report-runs/${run.id}/files/${file.id}?inline=1` : null,
      })),
      latestDraft: drafts[0] || null,
    };
  }));
  return jsonOk({ reports });
}
