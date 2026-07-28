import { lte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { generatedFiles, getDb, sourceDocuments } from "@/lib/db";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  if (!db) return NextResponse.json({ error: "DATABASE_URL is not configured" }, { status: 503 });
  const now = new Date();
  const [files, sources] = await Promise.all([
    db.select({ id: generatedFiles.id }).from(generatedFiles).where(lte(generatedFiles.expiresAt, now)),
    db.select({ id: sourceDocuments.id }).from(sourceDocuments).where(lte(sourceDocuments.expiresAt, now)),
  ]);
  await Promise.all([
    files.length ? db.update(generatedFiles).set({ contentBase64: null }).where(lte(generatedFiles.expiresAt, now)) : Promise.resolve(),
    sources.length ? db.update(sourceDocuments).set({ content: null }).where(lte(sourceDocuments.expiresAt, now)) : Promise.resolve(),
  ]);
  return NextResponse.json({ ok: true, retentionDays: 30, purgedArtifacts: files.length, purgedSourceExcerpts: sources.length });
}
