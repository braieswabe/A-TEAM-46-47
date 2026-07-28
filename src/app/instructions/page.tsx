import fs from "node:fs";
import path from "node:path";
import SetupGuide from "../setup-guide";

export const metadata = {
  title: "Custom GPT Setup | Status Sheets API",
  description: "Step-by-step setup instructions for connecting Conversion Status Sheets to a Custom GPT.",
};

export default function InstructionsPage() {
  const instructions = fs.readFileSync(path.join(process.cwd(), "docs/gpt-instructions.md"), "utf8");
  return (
    <SetupGuide
      appName="Conversion Status Sheets"
      shortName="Status Sheets"
      description="An internal reporting assistant that assembles sourced weekly client status sheets from Jira, Outlook, CSV performance data, and Confluence context."
      productionUrl="https://conversion-status-sheets-gpt.vercel.app"
      accent="#E36A22"
      environment={[
        { name: "GPT_ACTION_SECRET", required: true, purpose: "Bearer secret used by the Custom GPT Action." },
        { name: "DATABASE_URL", required: true, purpose: "Neon connection used for clients, report runs, and history." },
        { name: "DASHBOARD_ACCESS_SECRET", required: true, purpose: "Separate secret for the private report gallery. Never reuse the GPT Action secret." },
        { name: "CRON_SECRET", required: true, purpose: "Protects the daily 30-day artifact and source-excerpt cleanup job." },
        { name: "JIRA_BASE_URL / JIRA_EMAIL / JIRA_API_TOKEN", required: true, purpose: "Read-only Jira evidence collection." },
        { name: "CONFLUENCE_*", required: false, purpose: "Supporting process and product context from Confluence." },
        { name: "MICROSOFT_GRAPH_* / OUTLOOK_USER_ID", required: true, purpose: "Outlook evidence and review-only email draft creation. Requires appropriate read and draft permissions." },
        { name: "BRAND_KIT_API_BASE_URL / BRAND_KIT_API_SECRET", required: false, purpose: "Optional connection to canonical Conversion brand guidance." },
      ]}
      instructions={instructions}
      starters={[
        "Create this week’s client status sheet.",
        "Generate the branded PNG, PDF, DOCX, and XLSX status package.",
        "Create an Outlook draft for the completed report, but do not send it.",
        "What changed for this client since the last report?",
        "Build a status sheet from Jira and this performance CSV.",
      ]}
      tests={[
        { prompt: "Run the Status Sheets readiness check and identify any unavailable sources.", expected: "Calls getDiagnostics and clearly reports database and integration readiness." },
        { prompt: "Create a report run for Acme Transportation for July 21–28, 2026.", expected: "Asks for missing search inputs, then calls createReportRun." },
        { prompt: "Generate the report run we just created.", expected: "Calls generateReportRun with the returned UUID and reports evidence or configuration errors." },
        { prompt: "Show me the generated report details and give me the PNG and PDF.", expected: "Calls getReportRun, reports evidence and warnings, then returns the requested file links." },
        { prompt: "Draft an email to the confirmed recipients with this report.", expected: "Calls createReportEmailDraft, returns sent=false and the Outlook draft link, and requires human review." },
      ]}
    />
  );
}
