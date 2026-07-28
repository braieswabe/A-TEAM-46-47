import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireActionAuth } from "@/lib/auth";
import { parsePerformanceCsv } from "@/lib/csv";
import { searchConfluenceContext } from "@/lib/confluence";
import {
  generatedFiles,
  getDb,
  performanceSnapshots,
  recommendations,
  reportRuns,
  sourceDocuments,
  statusItems,
} from "@/lib/db";
import { searchJiraIssues } from "@/lib/jira";
import { searchOutlookMessages } from "@/lib/outlook";
import { buildStatusReportData, EvidenceNote } from "@/lib/status-processor";
import { renderStatusArtifacts } from "@/lib/status-artifacts";
import { getStatusBrandContext } from "@/lib/brand-context";

type RunRequest = {
  jira?: { q?: string; project?: string; status?: string; limit?: number };
  outlook?: { q?: string; limit?: number };
  performanceCsv?: string;
  fixtureJiraIssues?: Awaited<ReturnType<typeof searchJiraIssues>>["issues"];
  fixtureOutlookMessages?: Awaited<ReturnType<typeof searchOutlookMessages>>["messages"];
  notes?: Array<Omit<EvidenceNote, "externalId">>;
};

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "client";
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireActionAuth(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 500);
  const { id } = await params;
  const [run] = await db.select().from(reportRuns).where(eq(reportRuns.id, id)).limit(1);
  if (!run) return jsonError("Report run not found", 404);
  if (run.status === "complete") return jsonError("Report run is already complete; create a new run to regenerate it", 409);

  await db.update(reportRuns).set({ status: "generating", updatedAt: new Date() }).where(eq(reportRuns.id, id));

  try {
    const request = (run.request || {}) as RunRequest;
    const jiraResult = request.fixtureJiraIssues
      ? { count: request.fixtureJiraIssues.length, issues: request.fixtureJiraIssues, jql: "fixture" }
      : await searchJiraIssues({
          q: request.jira?.q || run.clientName,
          project: request.jira?.project,
          status: request.jira?.status,
          startDate: run.periodStart,
          endDate: run.periodEnd,
          limit: request.jira?.limit,
        }).catch((error) => ({
          count: 0,
          issues: [],
          jql: null,
          error: error instanceof Error ? error.message : "Jira source unavailable",
        }));
    const outlookResult = request.fixtureOutlookMessages
      ? { count: request.fixtureOutlookMessages.length, messages: request.fixtureOutlookMessages }
      : await searchOutlookMessages({
          q: request.outlook?.q || run.clientName,
          startDate: run.periodStart,
          endDate: run.periodEnd,
          limit: request.outlook?.limit,
        }).catch((error) => ({
          count: 0,
          messages: [],
          error: error instanceof Error ? error.message : "Outlook source unavailable",
        }));
    const confluenceResult = await searchConfluenceContext(request.jira?.q || run.clientName).catch((err) => ({
      count: 0,
      pages: [],
      error: (err as Error).message,
    }));
    const metrics = parsePerformanceCsv(request.performanceCsv);
    const notes: EvidenceNote[] = (request.notes || []).map((note, index) => ({
      ...note,
      externalId: `note-${index + 1}`,
    }));
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const sourcesToPersist = [
      ...jiraResult.issues.map((issue) => ({
        reportRunId: id,
        sourceType: "jira",
        externalId: issue.key,
        title: issue.summary,
        url: issue.url,
        author: issue.assignee,
        sourceDate: issue.updated,
        content: issue.descriptionText,
        metadata: issue,
        expiresAt,
      })),
      ...outlookResult.messages.map((message) => ({
        reportRunId: id,
        sourceType: "outlook",
        externalId: message.id,
        title: message.subject,
        url: message.webLink,
        author: message.from,
        sourceDate: message.receivedDateTime,
        content: message.bodyPreview,
        metadata: message,
        expiresAt,
      })),
      ...confluenceResult.pages.map((page) => ({
        reportRunId: id,
        sourceType: "confluence",
        externalId: page.id,
        title: page.title,
        url: page.url,
        content: page.excerpt,
        metadata: page,
        expiresAt,
      })),
      ...notes.map((note) => ({
        reportRunId: id,
        sourceType: note.sourceType,
        externalId: note.externalId,
        title: note.title,
        url: note.url,
        author: note.author,
        sourceDate: note.sourceDate,
        content: note.content,
        metadata: { sourceType: note.sourceType },
        expiresAt,
      })),
    ];

    if (sourcesToPersist.length) {
      await db.insert(sourceDocuments).values(sourcesToPersist);
    }

    if (metrics.length) {
      await db.insert(performanceSnapshots).values(
        metrics.map((metric) => ({
          reportRunId: id,
          clientId: run.clientId,
          metricName: metric.metricName,
          strategy: metric.strategy,
          campaign: metric.campaign,
          location: metric.location,
          product: metric.product,
          value: metric.value,
          periodStart: metric.periodStart || run.periodStart,
          periodEnd: metric.periodEnd || run.periodEnd,
          metadata: metric.metadata,
        })),
      );
    }

    const reportData = buildStatusReportData({
      clientName: run.clientName,
      reportDate: run.reportDate,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      jiraIssues: jiraResult.issues,
      outlookMessages: outlookResult.messages,
      metrics,
      notes,
      contextPages: confluenceResult.pages,
    });
    const sourceIdByExternal = new Map<string, string>();
    const persistedSources = await db
      .select()
      .from(sourceDocuments)
      .where(eq(sourceDocuments.reportRunId, id))
      .limit(5000);
    for (const source of persistedSources) {
      if (source.externalId) sourceIdByExternal.set(source.externalId, source.id);
    }

    if (reportData.items.length) {
      await db.insert(statusItems).values(
        reportData.items.map((item) => ({
          reportRunId: id,
          clientId: run.clientId,
          section: item.section,
          project: item.project,
          dueDate: item.dueDate,
          status: item.status,
          notes: item.notes,
          sourceIds: item.sourceIds.map((sourceId) => sourceIdByExternal.get(sourceId) || sourceId),
        })),
      );
    }
    await db.insert(recommendations).values(
      reportData.recommendations.map((rec) => ({
        reportRunId: id,
        clientId: run.clientId,
        category: rec.category,
        summary: rec.summary,
        rationale: rec.rationale,
        priority: rec.priority,
        sourceIds: rec.sourceIds.map((sourceId) => sourceIdByExternal.get(sourceId) || sourceId),
      })),
    );

    const brandContext = await getStatusBrandContext();
    const artifacts = await renderStatusArtifacts(reportData, brandContext);
    const files = await db
      .insert(generatedFiles)
      .values(artifacts.map((artifact) => ({
        reportRunId: id,
        kind: artifact.kind,
        fileName: artifact.fileName,
        mimeType: artifact.mimeType,
        contentBase64: artifact.buffer.toString("base64"),
        sizeBytes: artifact.buffer.length,
        expiresAt,
      })))
      .returning();

    const sourceCounts = {
      jira: jiraResult.count,
      outlook: outlookResult.count,
      confluence: confluenceResult.count,
      performanceCsvRows: metrics.length,
      notes: notes.length,
    };
    await db
      .update(reportRuns)
      .set({
        status: "complete",
        sourceCounts,
        evidenceSummary: {
          jiraJql: "jql" in jiraResult ? jiraResult.jql : null,
          generatedFileIds: files.map((file) => file.id),
          confluenceError: "error" in confluenceResult ? confluenceResult.error : null,
          jiraError: "error" in jiraResult ? jiraResult.error : null,
          outlookError: "error" in outlookResult ? outlookResult.error : null,
          warnings: [
            "error" in jiraResult ? `Jira was unavailable: ${jiraResult.error}` : null,
            "error" in outlookResult ? `Outlook was unavailable: ${outlookResult.error}` : null,
            metrics.length ? null : "No structured performance CSV was available.",
            confluenceResult.count ? null : "No sourced industry-trend context was available.",
            brandContext.warning,
          ].filter(Boolean),
          brand: {
            source: brandContext.source,
            sourceQuality: brandContext.sourceQuality,
            typography: brandContext.typography,
            primaryColor: brandContext.colors.primary,
          },
        },
        updatedAt: new Date(),
      })
      .where(eq(reportRuns.id, id));

    return jsonOk({
      ok: true,
      reportRunId: id,
      status: "complete",
      sourceCounts,
      statusItemCount: reportData.items.length,
      recommendations: reportData.recommendations,
      brand: {
        source: brandContext.source,
        sourceQuality: brandContext.sourceQuality,
        warning: brandContext.warning,
      },
      expiresAt: expiresAt.toISOString(),
      files: files.map((file) => ({
        id: file.id,
        kind: file.kind,
        fileName: file.fileName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        downloadPath: file.kind === "xlsx"
          ? `/api/report-runs/${id}/download`
          : `/api/report-runs/${id}/files/${file.id}`,
      })),
    });
  } catch (err) {
    await db
      .update(reportRuns)
      .set({
        status: "failed",
        evidenceSummary: { error: (err as Error).message },
        updatedAt: new Date(),
      })
      .where(eq(reportRuns.id, id));
    return jsonError((err as Error).message, 502);
  }
}
