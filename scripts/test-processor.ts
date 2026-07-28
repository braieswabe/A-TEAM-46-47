import fs from "node:fs";
import path from "node:path";
import { parsePerformanceCsv } from "../src/lib/csv";
import { buildStatusReportData } from "../src/lib/status-processor";
import { generateStatusWorkbook } from "../src/lib/xlsx";

async function main() {
  const csv = fs.readFileSync(path.join(process.cwd(), "fixtures/performance.csv"), "utf8");
  const metrics = parsePerformanceCsv(csv);
  const data = buildStatusReportData({
    clientName: "Paper Transport",
    reportDate: "2026-07-28",
    periodStart: "2026-07-21",
    periodEnd: "2026-07-28",
    metrics,
    jiraIssues: [
      {
        id: "jira-1",
        key: "PT-101",
        url: "https://conversionia.atlassian.net/browse/PT-101",
        summary: "Indeed Access",
        status: "In Progress",
        assignee: "Conversion PM",
        labels: [],
      },
      {
        id: "jira-2",
        key: "PT-102",
        url: "https://conversionia.atlassian.net/browse/PT-102",
        summary: "Referral website blocked waiting on client",
        status: "Blocked",
        labels: ["client"],
      },
      {
        id: "jira-3",
        key: "PT-103",
        url: "https://conversionia.atlassian.net/browse/PT-103",
        summary: "September blog",
        status: "Complete",
        labels: [],
      },
    ],
    outlookMessages: [
      {
        id: "mail-1",
        subject: "Social ad refresh needs updated client images",
        from: "ae@conversionia.com",
        bodyPreview: "Please provide horizontal and vertical video plus images with people and trucks.",
      },
    ],
  });
  const workbook = await generateStatusWorkbook(data);
  if (workbook.length < 1000) throw new Error("Generated workbook is unexpectedly small");
  console.log(JSON.stringify({ metrics: metrics.length, items: data.items.length, workbookBytes: workbook.length }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
