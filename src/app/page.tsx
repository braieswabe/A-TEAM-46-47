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
    description: "Fetch evidence, classify the rows, build the XLSX workbook, and save the run to report history.",
    group: "Report workflow",
    response: "Generated report summary, evidence counts, and file metadata.",
    caution: "Contacts configured integrations and writes report history. The run must already exist.",
    params: [path("id", "report run UUID")],
    body: "{}",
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
      description="Create evidence-backed weekly reports from Jira, Outlook, CSV performance data, and Confluence context—then generate and download the finished workbook."
      version="0.1.0"
      productionUrl="https://conversion-status-sheets-gpt.vercel.app"
      localUrl="http://localhost:3102"
      accent="#E36A22"
      endpoints={endpoints}
    />
  );
}
