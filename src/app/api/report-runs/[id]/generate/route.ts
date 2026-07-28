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
import { buildStatusReportData } from "@/lib/status-processor";
import { generateStatusWorkbook } from "@/lib/xlsx";

type RunRequest = {
  jira?: { q?: string; project?: string; status?: string; limit?: number };
  outlook?: { q?: string; limit?: number };
  performanceCsv?: string;
  fixtureJiraIssues?: Awaited<ReturnType<typeof searchJiraIssues>>["issues"];
  fixtureOutlookMessages?: Awaited<ReturnType<typeof searchOutlookMessages>>["messages"];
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
        });
    const outlookResult = request.fixtureOutlookMessages
      ? { count: request.fixtureOutlookMessages.length, messages: request.fixtureOutlookMessages }
      : await searchOutlookMessages({
          q: request.outlook?.q || run.clientName,
          startDate: run.periodStart,
          endDate: run.periodEnd,
          limit: request.outlook?.limit,
        });
    const confluenceResult = await searchConfluenceContext(request.jira?.q || run.clientName).catch((err) => ({
      count: 0,
      pages: [],
      error: (err as Error).message,
    }));
    const metrics = parsePerformanceCsv(request.performanceCsv);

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
      })),
      ...confluenceResult.pages.map((page) => ({
        reportRunId: id,
        sourceType: "confluence",
        externalId: page.id,
        title: page.title,
        url: page.url,
        content: page.excerpt,
        metadata: page,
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
      })),
    );

    const workbook = await generateStatusWorkbook(reportData);
    const fileName = `${slug(run.clientName)}-status-report-${run.reportDate}.xlsx`;
    const [file] = await db
      .insert(generatedFiles)
      .values({
        reportRunId: id,
        fileName,
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        contentBase64: workbook.toString("base64"),
        sizeBytes: workbook.length,
      })
      .returning();

    const sourceCounts = {
      jira: jiraResult.count,
      outlook: outlookResult.count,
      confluence: confluenceResult.count,
      performanceCsvRows: metrics.length,
    };
    await db
      .update(reportRuns)
      .set({
        status: "complete",
        sourceCounts,
        evidenceSummary: {
          jiraJql: "jql" in jiraResult ? jiraResult.jql : null,
          generatedFileId: file.id,
          confluenceError: "error" in confluenceResult ? confluenceResult.error : null,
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
      file: {
        id: file.id,
        fileName,
        sizeBytes: workbook.length,
        downloadPath: `/api/report-runs/${id}/download`,
      },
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
