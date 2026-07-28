import fs from "node:fs";
import path from "node:path";
import React from "react";
import { ImageResponse } from "next/og.js";
import JSZip from "jszip";
import type { StatusBrandContext } from "./brand-context.ts";
import type { StatusWorkbookData } from "./status-processor.ts";
import { generateStatusWorkbook } from "./xlsx.ts";

export type StatusArtifact = {
  kind: "png" | "pdf" | "docx" | "xlsx";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
};

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "client";
}

function esc(value: unknown) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function truncate(value: unknown, max = 90) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function logoDataUri() {
  const logo = fs.readFileSync(path.join(process.cwd(), "public", "conversion-logo.svg"));
  return `data:image/svg+xml;base64,${logo.toString("base64")}`;
}

function statusSvg(data: StatusWorkbookData) {
  const visibleItems = data.items.slice(0, 9);
  const visibleRecommendations = data.recommendations.slice(0, 2);
  const rowHeight = 68;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1200" viewBox="0 0 1800 1200">
    <rect width="1800" height="1200" fill="#F1F1EF"/>
    <rect width="1800" height="18" fill="#D11438"/>
    <rect x="55" y="55" width="1690" height="1090" fill="#FFFFFF"/>
    <image href="${logoDataUri()}" x="1450" y="70" width="245" height="78" preserveAspectRatio="xMidYMid meet"/>
    <text x="100" y="122" font-family="Roboto, Arial" font-size="18" font-weight="800" letter-spacing="3" fill="#D11438">WEEKLY CLIENT REPORT</text>
    <text x="100" y="190" font-family="Roboto, Arial" font-size="48" font-weight="800" fill="#242426">${esc(truncate(data.title, 48))}</text>
    <text x="100" y="232" font-family="Roboto, Arial" font-size="22" fill="#77777B">${esc(data.reportDate)} · ${data.evidenceSummary.jira} Jira · ${data.evidenceSummary.outlook} Outlook · ${data.evidenceSummary.notes} notes · ${data.evidenceSummary.metrics} metrics</text>
    ${data.healthMetrics.slice(0, 4).map((metric, index) => {
      const x = 100 + index * 405;
      return `<rect x="${x}" y="275" width="370" height="105" fill="${index === 0 ? "#242426" : "#F5F5F3"}"/>
        <text x="${x + 22}" y="315" font-family="Roboto, Arial" font-size="14" font-weight="800" letter-spacing="2" fill="${index === 0 ? "#D11438" : "#77777B"}">${esc(truncate(metric.label, 28).toUpperCase())}</text>
        <text x="${x + 22}" y="355" font-family="Roboto, Arial" font-size="21" font-weight="700" fill="${index === 0 ? "#FFFFFF" : "#242426"}">${esc(truncate(metric.value, 31))}</text>`;
    }).join("")}
    <rect x="100" y="425" width="1600" height="48" fill="#D11438"/>
    <text x="125" y="457" font-family="Roboto, Arial" font-size="16" font-weight="800" fill="#FFFFFF">STATUS</text>
    <text x="360" y="457" font-family="Roboto, Arial" font-size="16" font-weight="800" fill="#FFFFFF">PROJECT / EVIDENCE-BACKED UPDATE</text>
    <text x="1450" y="457" font-family="Roboto, Arial" font-size="16" font-weight="800" fill="#FFFFFF">SOURCES</text>
    ${visibleItems.map((item, index) => {
      const y = 473 + index * rowHeight;
      return `<rect x="100" y="${y}" width="1600" height="${rowHeight}" fill="${index % 2 ? "#FAFAF9" : "#FFFFFF"}" stroke="#E2E2E0"/>
        <text x="125" y="${y + 29}" font-family="Roboto, Arial" font-size="14" font-weight="800" fill="#77777B">${esc(item.section.replace("ITEMS ", "").slice(0, 22))}</text>
        <text x="360" y="${y + 26}" font-family="Roboto, Arial" font-size="19" font-weight="700" fill="#242426">${esc(truncate(item.project, 62))}</text>
        <text x="360" y="${y + 51}" font-family="Roboto, Arial" font-size="14" fill="#77777B">${esc(truncate(item.notes, 100))}</text>
        <text x="1450" y="${y + 39}" font-family="Roboto, Arial" font-size="16" font-weight="700" fill="#D11438">${item.sourceIds.length} source${item.sourceIds.length === 1 ? "" : "s"}</text>`;
    }).join("")}
    <rect x="100" y="1090" width="1600" height="1" fill="#D8D8D6"/>
    <text x="100" y="1125" font-family="Roboto, Arial" font-size="15" fill="#77777B">${esc(truncate(visibleRecommendations.map((item) => `${item.classification}: ${item.summary}`).join(" · "), 180))}</text>
  </svg>`);
}

function statusReportElement(data: StatusWorkbookData, brand?: StatusBrandContext) {
  const h = React.createElement;
  const items = data.items.slice(0, 8);
  const red = brand?.colors.primary || "#D11438";
  const charcoal = brand?.colors.charcoal || "#242426";
  const grey = brand?.colors.grey || "#77777B";
  const label = (text: string, color = "#77777B") => h("div", {
    style: { display: "flex", color, fontSize: 15, fontWeight: 800, letterSpacing: 2, textTransform: "uppercase" },
  }, text);
  return h("div", {
    style: {
      width: 1800,
      height: 1200,
      display: "flex",
      flexDirection: "column",
      background: "#F1F1EF",
      borderTop: `18px solid ${red}`,
      padding: "36px 55px 55px",
      color: charcoal,
      fontFamily: `${brand?.typography || "Roboto"}, Arial, sans-serif`,
    },
  },
  h("div", { style: { display: "flex", flexDirection: "column", flex: 1, background: "#FFFFFF", padding: "28px 45px 32px" } },
    h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
      h("div", { style: { display: "flex", flexDirection: "column" } },
        label("Weekly Client Report", red),
        h("div", { style: { display: "flex", fontSize: 46, fontWeight: 800, marginTop: 14 } }, truncate(data.title, 52)),
        h("div", { style: { display: "flex", color: grey, fontSize: 19, marginTop: 10 } },
          `${data.reportDate} · ${data.evidenceSummary.jira} Jira · ${data.evidenceSummary.outlook} Outlook · ${data.evidenceSummary.notes} notes · ${data.evidenceSummary.metrics} metrics`,
        ),
      ),
      h("img", { src: logoDataUri(), width: 245, height: 68, alt: "Conversion Interactive Agency" }),
    ),
    h("div", { style: { display: "flex", gap: 24, marginTop: 30 } },
      ...data.healthMetrics.slice(0, 4).map((metric, index) => h("div", {
        key: `${metric.label}-${index}`,
        style: { flex: 1, minHeight: 100, display: "flex", flexDirection: "column", background: index === 0 ? charcoal : "#F5F5F3", padding: "20px 24px" },
      },
      label(truncate(metric.label, 28), index === 0 ? red : grey),
      h("div", { style: { display: "flex", color: index === 0 ? "#FFFFFF" : charcoal, fontSize: 20, fontWeight: 700, marginTop: 13 } }, truncate(metric.value, 31)),
      )),
    ),
    h("div", { style: { display: "flex", alignItems: "center", background: red, color: "#FFFFFF", height: 46, padding: "0 24px", marginTop: 30, fontSize: 15, fontWeight: 800 } },
      h("div", { style: { display: "flex", width: 230 } }, "STATUS"),
      h("div", { style: { display: "flex", flex: 1 } }, "PROJECT / EVIDENCE-BACKED UPDATE"),
      h("div", { style: { display: "flex", width: 130 } }, "SOURCES"),
    ),
    h("div", { style: { display: "flex", flexDirection: "column" } },
      ...items.map((item, index) => h("div", {
        key: `${item.project}-${index}`,
        style: { minHeight: 69, display: "flex", alignItems: "center", background: index % 2 ? "#FAFAF9" : "#FFFFFF", borderBottom: "1px solid #E2E2E0", padding: "10px 24px" },
      },
      h("div", { style: { display: "flex", width: 230, color: grey, fontSize: 14, fontWeight: 800 } }, item.section.replace("ITEMS ", "").slice(0, 22)),
      h("div", { style: { display: "flex", flex: 1, flexDirection: "column" } },
        h("div", { style: { display: "flex", fontSize: 18, fontWeight: 700 } }, truncate(item.project, 66)),
        h("div", { style: { display: "flex", color: grey, fontSize: 13, marginTop: 5 } }, truncate(item.notes, 115)),
      ),
      h("div", { style: { display: "flex", width: 130, color: red, fontSize: 16, fontWeight: 800 } }, `${item.sourceIds.length} source${item.sourceIds.length === 1 ? "" : "s"}`),
      )),
    ),
    h("div", { style: { display: "flex", alignItems: "center", marginTop: "auto", borderTop: "1px solid #D8D8D6", paddingTop: 18 } },
      h("div", { style: { display: "flex", color: red, fontSize: 13, fontWeight: 800, textTransform: "uppercase", width: 190 } }, data.recommendations[0]?.classification?.replace("_", " ") || "suggested action"),
      h("div", { style: { display: "flex", color: "#55555A", fontSize: 15, flex: 1 } }, truncate(data.recommendations[0]?.summary || "No recommendation available.", 150)),
    ),
  ));
}

function pdfEsc(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/[^\x20-\x7E]/g, " ");
}

function makeReportPdf(data: StatusWorkbookData) {
  const pageWidth = 792;
  const pageHeight = 612;
  const commands = [
    "0.82 0.08 0.22 rg 0 594 792 18 re f",
    "0.95 0.95 0.94 rg 28 28 736 548 re f",
    "1 1 1 rg 42 42 708 520 re f",
    `BT /F1 11 Tf 0.82 0.08 0.22 rg 65 535 Td (${pdfEsc("WEEKLY CLIENT REPORT")}) Tj ET`,
    `BT /F2 25 Tf 0.14 0.14 0.15 rg 65 492 Td (${pdfEsc(truncate(data.title, 55))}) Tj ET`,
    `BT /F1 10 Tf 0.4 0.4 0.43 rg 65 465 Td (${pdfEsc(`${data.reportDate} | ${data.evidenceSummary.jira} Jira | ${data.evidenceSummary.outlook} Outlook | ${data.evidenceSummary.notes} notes | ${data.evidenceSummary.metrics} metrics`)}) Tj ET`,
    "0.82 0.08 0.22 rg 65 420 662 25 re f",
    `BT /F2 10 Tf 1 1 1 rg 78 428 Td (${pdfEsc("STATUS | PROJECT | SOURCES")}) Tj ET`,
  ];
  data.items.slice(0, 10).forEach((item, index) => {
    const y = 394 - index * 31;
    if (index % 2) commands.push(`0.98 0.98 0.97 rg 65 ${y - 6} 662 29 re f`);
    commands.push(`BT /F2 8 Tf 0.4 0.4 0.43 rg 78 ${y + 5} Td (${pdfEsc(item.status.toUpperCase())}) Tj ET`);
    commands.push(`BT /F1 9 Tf 0.14 0.14 0.15 rg 160 ${y + 5} Td (${pdfEsc(truncate(item.project, 70))}) Tj ET`);
    commands.push(`BT /F2 8 Tf 0.82 0.08 0.22 rg 660 ${y + 5} Td (${item.sourceIds.length}) Tj ET`);
  });
  const recommendation = data.recommendations[0];
  if (recommendation) {
    commands.push(`BT /F2 9 Tf 0.82 0.08 0.22 rg 65 70 Td (${pdfEsc(recommendation.classification.replace("_", " ").toUpperCase())}) Tj ET`);
    commands.push(`BT /F1 8 Tf 0.3 0.3 0.32 rg 65 54 Td (${pdfEsc(truncate(recommendation.summary, 125))}) Tj ET`);
  }
  const content = Buffer.from(commands.join("\n"));
  const objects: Buffer[] = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"),
    Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from("\nendstream")]),
  ];
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary")];
  const offsets = [0];
  let offset = chunks[0].length;
  objects.forEach((object, index) => {
    offsets.push(offset);
    const chunk = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), object, Buffer.from("\nendobj\n")]);
    chunks.push(chunk);
    offset += chunk.length;
  });
  const xrefOffset = offset;
  const xref = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets.slice(1).map((value) => `${String(value).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  ].join("");
  chunks.push(Buffer.from(xref));
  return Buffer.concat(chunks);
}

function wordParagraph(text: string, style?: string) {
  const styleXml = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : "";
  return `<w:p>${styleXml}<w:r><w:rPr><w:rFonts w:ascii="Roboto" w:hAnsi="Roboto"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
}

async function makeDocx(data: StatusWorkbookData) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
  zip.folder("_rels")!.file(".rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  const body = [
    wordParagraph(data.title, "Title"),
    wordParagraph(`Report date: ${data.reportDate}`),
    wordParagraph("Evidence summary", "Heading1"),
    wordParagraph(`${data.evidenceSummary.jira} Jira issues · ${data.evidenceSummary.outlook} Outlook messages · ${data.evidenceSummary.notes} notes · ${data.evidenceSummary.metrics} metrics · ${data.evidenceSummary.confluence} Confluence pages`),
    wordParagraph("Status items", "Heading1"),
    ...data.items.flatMap((item) => [
      wordParagraph(`${item.section} · ${item.project}`, "Heading2"),
      wordParagraph(`${item.status} · ${item.notes || ""} [${item.sourceIds.length} source(s)]`),
    ]),
    wordParagraph("Recommendations", "Heading1"),
    ...data.recommendations.map((item) => wordParagraph(`${item.classification.replace("_", " ").toUpperCase()} · ${item.category}: ${item.summary} ${item.rationale}`)),
    wordParagraph("Industry context", "Heading1"),
    ...data.trends.map((trend) => wordParagraph(`• ${trend}`)),
  ].join("");
  zip.folder("word")!.file("document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>`);
  zip.folder("word")!.file("styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:rFonts w:ascii="Roboto"/><w:b/><w:color w:val="D11438"/><w:sz w:val="36"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="Heading 1"/><w:rPr><w:rFonts w:ascii="Roboto"/><w:b/><w:sz w:val="28"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="Heading 2"/><w:rPr><w:rFonts w:ascii="Roboto"/><w:b/><w:sz w:val="22"/></w:rPr></w:style></w:styles>`);
  return zip.generateAsync({ type: "nodebuffer" });
}

export async function renderStatusArtifacts(data: StatusWorkbookData, brand?: StatusBrandContext): Promise<StatusArtifact[]> {
  const fileBase = `${slug(data.title.replace(/project status report/i, ""))}-status-report-${data.reportDate}`;
  const image = new ImageResponse(
    statusReportElement(data, brand),
    { width: 1800, height: 1200 },
  );
  const png = Buffer.from(await image.arrayBuffer());
  const pdfBuffer = makeReportPdf(data);
  const docx = await makeDocx(data);
  const xlsx = await generateStatusWorkbook(data);
  return [
    { kind: "png", fileName: `${fileBase}.png`, mimeType: "image/png", buffer: png },
    { kind: "pdf", fileName: `${fileBase}.pdf`, mimeType: "application/pdf", buffer: pdfBuffer },
    { kind: "docx", fileName: `${fileBase}.docx`, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: docx },
    { kind: "xlsx", fileName: `${fileBase}.xlsx`, mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: xlsx },
  ];
}
