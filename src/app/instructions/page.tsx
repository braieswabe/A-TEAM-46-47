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
        { name: "JIRA_BASE_URL / JIRA_EMAIL / JIRA_API_TOKEN", required: true, purpose: "Read-only Jira evidence collection." },
        { name: "CONFLUENCE_*", required: false, purpose: "Supporting process and product context from Confluence." },
        { name: "MICROSOFT_GRAPH_* / OUTLOOK_USER_ID", required: false, purpose: "Outlook evidence. Required when email sourcing is expected." },
        { name: "BRAND_KIT_API_BASE_URL / BRAND_KIT_API_SECRET", required: false, purpose: "Optional connection to canonical Conversion brand guidance." },
      ]}
      instructions={instructions}
      starters={[
        "Create this week’s client status sheet.",
        "Generate and download the latest status workbook.",
        "What changed for this client since the last report?",
        "Build a status sheet from Jira and this performance CSV.",
      ]}
      tests={[
        { prompt: "Run the Status Sheets readiness check and identify any unavailable sources.", expected: "Calls getDiagnostics and clearly reports database and integration readiness." },
        { prompt: "Create a report run for Acme Transportation for July 21–28, 2026.", expected: "Asks for missing search inputs, then calls createReportRun." },
        { prompt: "Generate the report run we just created.", expected: "Calls generateReportRun with the returned UUID and reports evidence or configuration errors." },
        { prompt: "Show me the generated report details, then give me the workbook.", expected: "Calls getReportRun followed by downloadReportRun." },
      ]}
    />
  );
}
