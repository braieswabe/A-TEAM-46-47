import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireActionAuth } from "@/lib/auth";
import {
  generatedFiles,
  getDb,
  deliveryDrafts,
  recommendations,
  reportRuns,
  sourceDocuments,
  statusItems,
} from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireActionAuth(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 500);
  const { id } = await params;
  const [run] = await db.select().from(reportRuns).where(eq(reportRuns.id, id)).limit(1);
  if (!run) return jsonError("Report run not found", 404);

  const [sources, items, recs, files, drafts] = await Promise.all([
    db.select().from(sourceDocuments).where(eq(sourceDocuments.reportRunId, id)).limit(1000),
    db.select().from(statusItems).where(eq(statusItems.reportRunId, id)).limit(1000),
    db.select().from(recommendations).where(eq(recommendations.reportRunId, id)).limit(100),
    db.select({
      id: generatedFiles.id,
      kind: generatedFiles.kind,
      fileName: generatedFiles.fileName,
      mimeType: generatedFiles.mimeType,
      sizeBytes: generatedFiles.sizeBytes,
      expiresAt: generatedFiles.expiresAt,
      createdAt: generatedFiles.createdAt,
    }).from(generatedFiles).where(eq(generatedFiles.reportRunId, id)).limit(10),
    db.select().from(deliveryDrafts).where(eq(deliveryDrafts.reportRunId, id)).limit(10),
  ]);

  return jsonOk({
    ok: true,
    reportRun: run,
    sources,
    statusItems: items,
    recommendations: recs,
    files: files.map((file) => ({
      id: file.id,
      kind: file.kind,
      fileName: file.fileName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      expired: Boolean(file.expiresAt && file.expiresAt.getTime() <= Date.now()),
      expiresAt: file.expiresAt,
      downloadPath: file.kind === "xlsx"
        ? `/api/report-runs/${id}/download`
        : `/api/report-runs/${id}/files/${file.id}`,
      createdAt: file.createdAt,
    })),
    deliveryDrafts: drafts,
  });
}
