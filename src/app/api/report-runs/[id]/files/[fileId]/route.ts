import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, requireActionAuth } from "@/lib/auth";
import { isDashboardAuthorized } from "@/lib/dashboard-auth";
import { generatedFiles, getDb } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  if (!isDashboardAuthorized(req)) {
    const denied = requireActionAuth(req);
    if (denied) return denied;
  }
  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 503);
  const { id, fileId } = await params;
  const [file] = await db.select().from(generatedFiles)
    .where(and(eq(generatedFiles.id, fileId), eq(generatedFiles.reportRunId, id))).limit(1);
  if (!file) return jsonError("Generated file not found", 404);
  if (!file.contentBase64 || (file.expiresAt && file.expiresAt.getTime() <= Date.now())) {
    return jsonError("Generated file has expired", 410);
  }
  return new Response(Buffer.from(file.contentBase64, "base64"), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `${req.nextUrl.searchParams.get("inline") === "1" ? "inline" : "attachment"}; filename="${file.fileName}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
