import type { JiraIssueSummary } from "./jira.ts";
import type { OutlookMessageSummary } from "./outlook.ts";
import type { PerformanceMetric } from "./csv.ts";

export type StatusSection =
  | "ITEMS WITH CONVERSION"
  | "ITEMS WITH CLIENT"
  | "ITEMS TO KEEP ON RADAR"
  | "ITEMS COMPLETED";

export type StatusReportItem = {
  section: StatusSection;
  project: string;
  dueDate?: string;
  status: string;
  notes?: string;
  sourceIds: string[];
  evidenceType: "sourced_fact";
};

export type StatusRecommendation = {
  category: string;
  summary: string;
  rationale: string;
  priority: string;
  classification: "calculated_observation" | "suggested_action";
  sourceIds: string[];
};

export type EvidenceNote = {
  sourceType: "meeting" | "note_tracker" | "manual";
  title: string;
  sourceDate: string;
  author?: string;
  content: string;
  url?: string;
  externalId: string;
};

export type StatusWorkbookData = {
  title: string;
  reportDate: string;
  agenda: string[];
  healthMetrics: Array<{ label: string; value: string }>;
  items: StatusReportItem[];
  recommendations: StatusRecommendation[];
  trends: string[];
  evidenceSummary: {
    jira: number;
    outlook: number;
    notes: number;
    metrics: number;
    confluence: number;
  };
};

function normalizeStatus(status?: string) {
  const s = (status || "").toLowerCase();
  if (s.includes("done") || s.includes("complete") || s.includes("closed")) return "Complete";
  if (s.includes("hold") || s.includes("blocked")) return "On hold";
  if (s.includes("review") || s.includes("progress") || s.includes("open")) return "In progress";
  return status || "In progress";
}

function sectionForIssue(issue: JiraIssueSummary): StatusSection {
  const hay = `${issue.summary} ${issue.status} ${issue.labels.join(" ")}`.toLowerCase();
  if (hay.includes("done") || hay.includes("complete") || hay.includes("closed")) {
    return "ITEMS COMPLETED";
  }
  if (hay.includes("client") || hay.includes("waiting") || hay.includes("blocked")) {
    return "ITEMS WITH CLIENT";
  }
  if (hay.includes("radar") || hay.includes("watch") || hay.includes("hold")) {
    return "ITEMS TO KEEP ON RADAR";
  }
  return "ITEMS WITH CONVERSION";
}

export function buildStatusReportData(options: {
  clientName: string;
  reportDate: string;
  periodStart: string;
  periodEnd: string;
  jiraIssues: JiraIssueSummary[];
  outlookMessages: OutlookMessageSummary[];
  metrics: PerformanceMetric[];
  notes?: EvidenceNote[];
  contextPages?: Array<{ id: string; title: string; excerpt?: string; url?: string }>;
}) {
  const items: StatusReportItem[] = options.jiraIssues.map((issue) => ({
    section: sectionForIssue(issue),
    project: issue.summary,
    dueDate: "",
    status: normalizeStatus(issue.status),
    notes: [issue.key, issue.assignee ? `Assignee: ${issue.assignee}` : "", issue.descriptionText || ""]
      .filter(Boolean)
      .join(" - ")
      .slice(0, 500),
    sourceIds: [issue.id],
    evidenceType: "sourced_fact" as const,
  }));

  for (const message of options.outlookMessages.slice(0, 8)) {
    const text = `${message.subject} ${message.bodyPreview || ""}`.toLowerCase();
    const section: StatusSection = text.includes("waiting") || text.includes("need")
      ? "ITEMS WITH CLIENT"
      : text.includes("complete") || text.includes("done")
        ? "ITEMS COMPLETED"
        : "ITEMS WITH CONVERSION";
    items.push({
      section,
      project: message.subject,
      dueDate: "",
      status: section === "ITEMS COMPLETED" ? "Complete" : "In progress",
      notes: `${message.from || "Email"}: ${message.bodyPreview || ""}`.slice(0, 500),
      sourceIds: [message.id],
      evidenceType: "sourced_fact",
    });
  }

  for (const note of options.notes || []) {
    const text = `${note.title} ${note.content}`.toLowerCase();
    const section: StatusSection = text.includes("complete") || text.includes("done")
      ? "ITEMS COMPLETED"
      : text.includes("waiting") || text.includes("client") || text.includes("need")
        ? "ITEMS WITH CLIENT"
        : text.includes("radar") || text.includes("risk") || text.includes("watch")
          ? "ITEMS TO KEEP ON RADAR"
          : "ITEMS WITH CONVERSION";
    items.push({
      section,
      project: note.title,
      dueDate: "",
      status: section === "ITEMS COMPLETED" ? "Complete" : "In progress",
      notes: `${note.sourceType.replace("_", " ")} · ${note.sourceDate}${note.author ? ` · ${note.author}` : ""}: ${note.content}`.slice(0, 500),
      sourceIds: [note.externalId],
      evidenceType: "sourced_fact",
    });
  }

  const uniqueByProject = new Map<string, StatusReportItem>();
  for (const item of items) {
    const key = item.project.toLowerCase().replace(/\s+/g, " ").trim();
    const existing = uniqueByProject.get(key);
    if (!existing) {
      uniqueByProject.set(key, item);
      continue;
    }
    uniqueByProject.set(key, {
      ...existing,
      sourceIds: Array.from(new Set([...existing.sourceIds, ...item.sourceIds])),
      notes: [existing.notes, item.notes].filter(Boolean).join(" | ").slice(0, 500),
      section: existing.section === "ITEMS COMPLETED" || item.section === "ITEMS COMPLETED"
        ? "ITEMS COMPLETED"
        : existing.section,
    });
  }
  const uniqueItems = Array.from(uniqueByProject.values());

  const metricSummary = options.metrics.slice(0, 4).map((m) => ({
    label: m.metricName,
    value: [m.value, m.strategy, m.campaign, m.location, m.product].filter(Boolean).join(" | "),
  }));

  return {
    title: `${options.clientName} Project Status Report`,
    reportDate: options.reportDate,
    agenda: [
      "Digital/performance update",
      "Project status review",
      "Open client needs",
      "Optimization and recommendation summary",
      "Industry trends summary",
    ],
    healthMetrics: metricSummary.length
      ? metricSummary
      : [
          { label: "Weekly Performance", value: "No CSV performance data provided" },
          { label: "Jira Evidence", value: `${options.jiraIssues.length} issues found` },
          { label: "Email Evidence", value: `${options.outlookMessages.length} messages found` },
          { label: "Reporting Period", value: `${options.periodStart} to ${options.periodEnd}` },
        ],
    items: uniqueItems,
    recommendations: [
      {
        category: "Optimization",
        summary: "Prioritize items with clear completion signals and resolve client-blocked work first.",
        rationale: "Generated from current Jira statuses and Outlook follow-up language.",
        priority: "high",
        classification: "suggested_action",
        sourceIds: uniqueItems.filter((item) => item.section === "ITEMS WITH CLIENT").flatMap((item) => item.sourceIds).slice(0, 10),
      },
      {
        category: "Performance",
        summary: options.metrics.length
          ? "Review strongest metrics by strategy, campaign, location, and product before changing spend."
          : "Add structured performance CSV data before making metric-based recommendations.",
        rationale: options.metrics.length
          ? "Performance CSV rows were included in this report run."
          : "No structured performance metrics were available in this run.",
        priority: "medium",
        classification: options.metrics.length ? "calculated_observation" : "suggested_action",
        sourceIds: options.metrics.map((metric) => `performance:${metric.metricName}`).slice(0, 10),
      },
    ],
    trends: options.contextPages?.length
      ? options.contextPages.slice(0, 3).map((page) => `${page.title}: ${page.excerpt || "Sourced Confluence context available."}`)
      : ["No sourced industry-trend context was available for this run."],
    evidenceSummary: {
      jira: options.jiraIssues.length,
      outlook: options.outlookMessages.length,
      notes: options.notes?.length || 0,
      metrics: options.metrics.length,
      confluence: options.contextPages?.length || 0,
    },
  } satisfies StatusWorkbookData;
}
