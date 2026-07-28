import ApiExplorer, { Endpoint } from "./api-explorer";

const path = (name: string, placeholder?: string) => ({
  name, in: "path" as const, required: true, placeholder,
});

const endpoints: Endpoint[] = [
  {
    id: "health",
    method: "GET",
    path: "/api/health",
    title: "Health check",
    description: "Confirm the Status Sheets service is running. This public endpoint does not require a token.",
    group: "System",
    response: "Service health and current timestamp.",
  },
  {
    id: "diagnostics",
    method: "GET",
    path: "/api/diagnostics",
    title: "Readiness diagnostics",
    description: "Check database connectivity and Jira, Outlook, Confluence, and GPT Action configuration.",
    group: "System",
    response: "Integration readiness and configuration diagnostics.",
  },
  {
    id: "create-run",
    method: "POST",
    path: "/api/report-runs",
    title: "Create report run",
    description: "Start a weekly status sheet job with a reporting period and optional Jira, Outlook, and performance CSV inputs.",
    group: "Report workflow",
    response: "A new report run with its generated UUID and created status.",
    caution: "Creates a client automatically when the supplied client name does not already exist.",
    body: JSON.stringify(
      {
        clientName: "Acme Transportation",
        reportDate: "2026-07-28",
        periodStart: "2026-07-21",
        periodEnd: "2026-07-28",
        jira: { q: "Acme", project: "", status: "", limit: 50 },
        outlook: { q: "Acme", limit: 25 },
        performanceCsv: "metric,value,strategy,campaign,location,product\nLeads,142,Growth,Summer Hiring,Dallas,Lead Assist",
        notes: [{ sourceType: "meeting", title: "Weekly client sync", sourceDate: "2026-07-28", author: "Account team", content: "Client approved the landing-page copy and requested updated photography." }],
      },
      null,
      2,
    ),
  },
  {
    id: "get-run",
    method: "GET",
    path: "/api/report-runs/{id}",
    title: "Get report run",
    description: "Retrieve a report run with source evidence, classified status items, recommendations, and generated file metadata.",
    group: "Report workflow",
    response: "Complete report run detail.",
    params: [path("id", "report run UUID")],
  },
  {
    id: "generate-run",
    method: "POST",
    path: "/api/report-runs/{id}/generate",
    title: "Generate status sheet",
    group: "Report workflow",
    description: "Fetch evidence, classify sourced facts, build branded PNG, PDF, DOCX, and XLSX files, and save report history.",
    response: "Generated report summary, evidence counts, warnings, expiry, and multi-format file manifest.",
    caution: "Contacts configured integrations and writes report history. The run must already exist.",
    params: [path("id", "report run UUID")],
    body: "{}",
  },
  {
    id: "download-file",
    method: "GET",
    path: "/api/report-runs/{id}/files/{fileId}",
    title: "Download report file",
    description: "Download one generated PNG, PDF, DOCX, or XLSX artifact before its 30-day expiry.",
    group: "Report workflow",
    response: "Binary report file.",
    params: [path("id", "report run UUID"), path("fileId", "generated file UUID")],
    binary: true,
  },
  {
    id: "email-draft",
    method: "POST",
    path: "/api/report-runs/{id}/email-draft",
    title: "Create Outlook draft",
    description: "Create a review-only Outlook draft with inline PNG and PDF, DOCX, and XLSX attachments.",
    group: "Delivery",
    response: "Outlook draft ID, web link, attachment manifest, and sent=false.",
    caution: "Never sends automatically. A person must review and send the Outlook draft.",
    params: [path("id", "completed report run UUID")],
    body: JSON.stringify({ to: ["reviewer@example.com"], cc: [], introductoryNote: "Please review this week's client status report." }, null, 2),
  },
  {
    id: "download-run",
    method: "GET",
    path: "/api/report-runs/{id}/download",
    title: "Download workbook",
    description: "Download the generated client status sheet as an Excel workbook.",
    group: "Report workflow",
    response: "Binary XLSX workbook. A successful test downloads the file automatically.",
    params: [path("id", "generated report run UUID")],
    binary: true,
  },
  {
    id: "client-progress",
    method: "GET",
    path: "/api/clients/{clientId}/progress",
    title: "Client progress history",
    description: "Review historical reports, completed items, radar items, and recommendations for one client.",
    group: "History",
    response: "Chronological client progress and recommendations.",
    params: [path("clientId", "client UUID")],
  },
];

export default function Home() {
  return (
    <ApiExplorer
      appName="Status Sheets API"
      eyebrow="Reporting operations"
      description="Create evidence-backed weekly reports from Jira, Outlook, performance data, Confluence, and supplied notes—then review branded PNG, PDF, DOCX, and XLSX packages."
      version="1.0.0"
      productionUrl="https://conversion-status-sheets-gpt.vercel.app"
      localUrl="http://localhost:3102"
      accent="#E36A22"
      endpoints={endpoints}
    />
  );
}
