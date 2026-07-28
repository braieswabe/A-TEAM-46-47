import { JiraIssueSummary } from "@/lib/jira";
import { OutlookMessageSummary } from "@/lib/outlook";
import { PerformanceMetric } from "@/lib/csv";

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
};

export type StatusWorkbookData = {
  title: string;
  reportDate: string;
  agenda: string[];
  healthMetrics: Array<{ label: string; value: string }>;
  items: StatusReportItem[];
  recommendations: Array<{ category: string; summary: string; rationale: string; priority: string }>;
  trends: string[];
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
    });
  }

  const uniqueItems = items.filter(
    (item, index, arr) =>
      arr.findIndex((candidate) => candidate.project.toLowerCase() === item.project.toLowerCase()) ===
      index,
  );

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
      },
    ],
    trends: [
      "Industry trend summary should be sourced from the current Talking Points or Confluence context before client delivery.",
    ],
  } satisfies StatusWorkbookData;
}
