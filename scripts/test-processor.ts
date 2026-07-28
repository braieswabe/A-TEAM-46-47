import fs from "node:fs";
import path from "node:path";
import { parsePerformanceCsv } from "../src/lib/csv.ts";
import { buildStatusReportData } from "../src/lib/status-processor.ts";
import { generateStatusWorkbook } from "../src/lib/xlsx.ts";
import { renderStatusArtifacts } from "../src/lib/status-artifacts.ts";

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
    notes: [{
      sourceType: "meeting",
      title: "Weekly client sync",
      sourceDate: "2026-07-28",
      author: "Account team",
      content: "Client approved landing-page copy and requested new photography.",
      externalId: "note-1",
    }],
    contextPages: [{
      id: "conf-1",
      title: "Driver recruiting trend",
      excerpt: "Current sourced context for the reporting period.",
    }],
  });
  const workbook = await generateStatusWorkbook(data);
  if (workbook.length < 1000) throw new Error("Generated workbook is unexpectedly small");
  const artifacts = await renderStatusArtifacts(data);
  const byKind = Object.fromEntries(artifacts.map((artifact) => [artifact.kind, artifact]));
  if (!byKind.png.buffer.subarray(1, 4).equals(Buffer.from("PNG"))) throw new Error("Invalid PNG signature");
  if (!byKind.pdf.buffer.subarray(0, 4).equals(Buffer.from("%PDF"))) throw new Error("Invalid PDF signature");
  if (!byKind.docx.buffer.subarray(0, 2).equals(Buffer.from("PK"))) throw new Error("Invalid DOCX signature");
  if (!byKind.xlsx.buffer.subarray(0, 2).equals(Buffer.from("PK"))) throw new Error("Invalid XLSX signature");
  const width = byKind.png.buffer.readUInt32BE(16);
  const height = byKind.png.buffer.readUInt32BE(20);
  if (width !== 1800 || height !== 1200) throw new Error("Unexpected status PNG dimensions");
  if (process.env.ARTIFACT_TEST_OUTPUT) {
    fs.mkdirSync(process.env.ARTIFACT_TEST_OUTPUT, { recursive: true });
    for (const artifact of artifacts) {
      fs.writeFileSync(path.join(process.env.ARTIFACT_TEST_OUTPUT, artifact.fileName), artifact.buffer);
    }
  }
  console.log(JSON.stringify({
    metrics: metrics.length,
    items: data.items.length,
    evidence: data.evidenceSummary,
    artifacts: Object.fromEntries(artifacts.map((artifact) => [artifact.kind, artifact.buffer.length])),
  }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
