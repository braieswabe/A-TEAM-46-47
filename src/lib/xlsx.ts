import JSZip from "jszip";
import type { StatusWorkbookData, StatusSection } from "./status-processor.ts";

const sections: StatusSection[] = [
  "ITEMS WITH CONVERSION",
  "ITEMS WITH CLIENT",
  "ITEMS TO KEEP ON RADAR",
  "ITEMS COMPLETED",
];

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cell(ref: string, value: string | number, style = 0) {
  if (typeof value === "number") return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t>${esc(value)}</t></is></c>`;
}

function row(index: number, values: Array<string | number>, style = 0) {
  const cells = values
    .map((value, i) => cell(`${String.fromCharCode(65 + i)}${index}`, value, style))
    .join("");
  return `<row r="${index}">${cells}</row>`;
}

function sheetXml(data: StatusWorkbookData) {
  const rows: string[] = [];
  let r = 1;
  rows.push(row(r++, [data.title, "", "", data.reportDate], 1));
  rows.push(row(r++, ["Agenda"], 2));
  for (const item of data.agenda) rows.push(row(r++, [item, "", "", ""], 0));
  rows.push(row(r++, ["Metric", "Value", "Metric", "Value"], 2));
  for (let i = 0; i < Math.max(1, Math.ceil(data.healthMetrics.length / 2)); i++) {
    const left = data.healthMetrics[i * 2];
    const right = data.healthMetrics[i * 2 + 1];
    rows.push(row(r++, [left?.label || "", left?.value || "", right?.label || "", right?.value || ""], 0));
  }
  rows.push(row(r++, ["PROJECT", "DUE DATE", "STATUS", "NOTES"], 3));
  for (const section of sections) {
    rows.push(row(r++, [section, "", "", ""], 4));
    const sectionItems = data.items.filter((item) => item.section === section);
    if (!sectionItems.length) rows.push(row(r++, ["No sourced items found", "", "", ""], 0));
    for (const item of sectionItems) {
      rows.push(row(r++, [item.project, item.dueDate || "", item.status, item.notes || ""], 0));
    }
  }
  rows.push(row(r++, ["RECOMMENDATIONS", "", "", ""], 3));
  for (const rec of data.recommendations) {
    rows.push(row(r++, [rec.category, rec.priority, rec.summary, rec.rationale], 0));
  }
  rows.push(row(r++, ["INDUSTRY TRENDS", "", "", ""], 3));
  for (const trend of data.trends) rows.push(row(r++, [trend, "", "", ""], 0));

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols><col min="1" max="1" width="42" customWidth="1"/><col min="2" max="2" width="20" customWidth="1"/><col min="3" max="3" width="18" customWidth="1"/><col min="4" max="4" width="90" customWidth="1"/></cols>
  <sheetData>${rows.join("")}</sheetData>
</worksheet>`;
}

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="20"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
  <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF000000"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD11438"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFA6A6A6"/></patternFill></fill></fills>
  <borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>
</styleSheet>`;

export async function generateStatusWorkbook(data: StatusWorkbookData) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  zip.folder("_rels")!.file(".rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.folder("xl")!.file("workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Status Report" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  zip.folder("xl")!.folder("_rels")!.file("workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  zip.folder("xl")!.folder("worksheets")!.file("sheet1.xml", sheetXml(data));
  zip.folder("xl")!.file("styles.xml", stylesXml);
  return zip.generateAsync({ type: "nodebuffer" });
}
