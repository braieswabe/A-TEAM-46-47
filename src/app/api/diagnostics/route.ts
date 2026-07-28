import { desc } from "drizzle-orm";
import { NextRequest } from "next/server";
import { jsonOk, requireActionAuth } from "@/lib/auth";
import { clients, generatedFiles, getDb, reportRuns, refreshRuns, statusItems } from "@/lib/db";
import { jiraConfigured } from "@/lib/jira";
import { outlookConfigured } from "@/lib/outlook";
import { confluenceConfigured } from "@/lib/confluence";
import { getStatusBrandContext } from "@/lib/brand-context";

export async function GET(req: NextRequest) {
  const denied = requireActionAuth(req);
  if (denied) return denied;

  const db = getDb();
  let database = {
    configured: Boolean(db),
    clients: 0,
    reportRuns: 0,
    statusItems: 0,
    generatedFiles: 0,
    latestRefreshRun: null as unknown,
  };
  if (db) {
    const [clientRows, runRows, itemRows, fileRows, latestRuns] = await Promise.all([
      db.select().from(clients).limit(10000),
      db.select().from(reportRuns).limit(10000),
      db.select().from(statusItems).limit(10000),
      db.select().from(generatedFiles).limit(10000),
      db.select().from(refreshRuns).orderBy(desc(refreshRuns.createdAt)).limit(1),
    ]);
    database = {
      configured: true,
      clients: clientRows.length,
      reportRuns: runRows.length,
      statusItems: itemRows.length,
      generatedFiles: fileRows.length,
      latestRefreshRun: latestRuns[0] || null,
    };
  }

  const brandContext = await getStatusBrandContext();
  return jsonOk({
    ok: true,
    service: "conversion-status-sheets-gpt",
    authConfigured: Boolean(process.env.GPT_ACTION_SECRET),
    database,
    jira: {
      configured: jiraConfigured(),
      baseUrl:
        process.env.JIRA_BASE_URL ||
        process.env.ATLASSIAN_BASE_URL ||
        process.env.CONFLUENCE_BASE_URL ||
        null,
      projectKeys: (process.env.JIRA_PROJECT_KEYS || "")
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean),
    },
    outlook: {
      configured: outlookConfigured(),
      userIdConfigured: Boolean(process.env.OUTLOOK_USER_ID),
    },
    confluence: {
      configured: confluenceConfigured(),
      baseUrl: process.env.CONFLUENCE_BASE_URL || null,
      spaceKey: process.env.CONFLUENCE_SPACE_KEY || null,
    },
    artifacts: {
      configured: true,
      formats: ["png", "pdf", "docx", "xlsx"],
      retentionDays: 30,
    },
    dashboard: {
      configured: Boolean(process.env.DASHBOARD_ACCESS_SECRET),
      sessionCookie: "httpOnly-secure-sameSite",
    },
    emailDrafts: {
      configured: outlookConfigured(),
      sendsAutomatically: false,
    },
    brandKit: {
      configured: Boolean(process.env.BRAND_KIT_API_BASE_URL && process.env.BRAND_KIT_API_SECRET),
      baseUrl: process.env.BRAND_KIT_API_BASE_URL || null,
      activeSource: brandContext.source,
      sourceQuality: brandContext.sourceQuality,
      warning: brandContext.warning,
    },
  });
}
