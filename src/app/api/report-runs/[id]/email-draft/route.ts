import { and, eq, ne } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk, requireActionAuth } from "@/lib/auth";
import { deliveryDrafts, generatedFiles, getDb, reportRuns } from "@/lib/db";
import { createOutlookDraft } from "@/lib/outlook";

const schema = z.object({
  to: z.array(z.string().email()).min(1),
  cc: z.array(z.string().email()).optional(),
  subject: z.string().min(1).optional(),
  introductoryNote: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireActionAuth(req);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.message);
  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 503);
  const { id } = await params;
  const [run] = await db.select().from(reportRuns).where(eq(reportRuns.id, id)).limit(1);
  if (!run) return jsonError("Report run not found", 404);
  if (run.status !== "complete") return jsonError("Generate the report package before creating an Outlook draft", 409);
  const files = await db.select().from(generatedFiles)
    .where(and(eq(generatedFiles.reportRunId, id), ne(generatedFiles.contentBase64, ""))).limit(10);
  const active = files.filter((file) => file.contentBase64 && (!file.expiresAt || file.expiresAt.getTime() > Date.now()));
  const png = active.find((file) => file.kind === "png");
  const attachments = active.map((file) => ({
    name: file.fileName,
    contentType: file.mimeType,
    contentBase64: file.contentBase64!,
    inline: file.kind === "png",
    contentId: file.kind === "png" ? "status-report-preview" : undefined,
  }));
  if (!png || !active.some((file) => file.kind === "xlsx")) {
    return jsonError("The active report package is incomplete or expired", 410);
  }
  const subject = parsed.data.subject || `${run.clientName} Status Report · ${run.reportDate}`;
  const htmlBody = `<p>${parsed.data.introductoryNote || `Please review the ${run.clientName} status report for ${run.periodStart} through ${run.periodEnd}.`}</p>
    <p><img src="cid:status-report-preview" alt="${run.clientName} status report preview" style="max-width:100%;height:auto"></p>
    <p><strong>Review required:</strong> This message is a draft. Verify client facts, recipients, recommendations, and attachments before sending.</p>`;
  const draft = await createOutlookDraft({
    to: parsed.data.to,
    cc: parsed.data.cc || [],
    subject,
    htmlBody,
    attachments,
  });
  const [saved] = await db.insert(deliveryDrafts).values({
    reportRunId: id,
    provider: "outlook",
    externalMessageId: draft.id,
    webLink: draft.webLink,
    status: "draft",
    recipients: { to: parsed.data.to, cc: parsed.data.cc || [] },
    subject,
  }).returning();
  return jsonOk({
    ok: true,
    delivery: "outlook_draft",
    sent: false,
    reviewRequired: true,
    draftId: saved.id,
    outlookMessageId: draft.id,
    webLink: draft.webLink,
    attachments: active.map((file) => ({ kind: file.kind, fileName: file.fileName, sizeBytes: file.sizeBytes })),
  }, { status: 201 });
}
