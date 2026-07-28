import { jsonOk } from "@/lib/auth";

export async function GET() {
  return jsonOk({
    ok: true,
    service: "conversion-status-sheets-gpt",
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    jiraConfigured: Boolean(
      (process.env.JIRA_API_TOKEN || process.env.CONFLUENCE_API_TOKEN) &&
        (process.env.JIRA_EMAIL || process.env.CONFLUENCE_EMAIL),
    ),
    outlookConfigured: Boolean(
      process.env.MICROSOFT_GRAPH_TENANT_ID &&
        process.env.MICROSOFT_GRAPH_CLIENT_ID &&
        process.env.MICROSOFT_GRAPH_CLIENT_SECRET &&
        process.env.OUTLOOK_USER_ID,
    ),
    confluenceConfigured: Boolean(process.env.CONFLUENCE_API_TOKEN && process.env.CONFLUENCE_EMAIL),
  });
}
