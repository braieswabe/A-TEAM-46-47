import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, requireActionAuth } from "@/lib/auth";
import { isDashboardAuthorized } from "@/lib/dashboard-auth";
import { generatedFiles, getDb } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDashboardAuthorized(req)) {
    const denied = requireActionAuth(req);
    if (denied) return denied;
  }

  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 500);
  const { id } = await params;
  const [file] = await db.select().from(generatedFiles)
    .where(and(eq(generatedFiles.reportRunId, id), eq(generatedFiles.kind, "xlsx"))).limit(1);
  if (!file) return jsonError("Generated file not found", 404);
  if (!file.contentBase64 || (file.expiresAt && file.expiresAt.getTime() <= Date.now())) {
    return jsonError("Generated workbook has expired", 410);
  }

  const body = Buffer.from(file.contentBase64, "base64");
  return new Response(body, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `attachment; filename="${file.fileName}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
