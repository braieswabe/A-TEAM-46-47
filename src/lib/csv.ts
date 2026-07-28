export type PerformanceMetric = {
  metricName: string;
  value: string;
  strategy?: string;
  campaign?: string;
  location?: string;
  product?: string;
  periodStart?: string;
  periodEnd?: string;
  metadata: Record<string, unknown>;
};

function parseLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (ch === '"' && quoted && next === '"') {
      current += '"';
      i++;
    } else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else current += ch;
  }
  cells.push(current.trim());
  return cells;
}

export function parsePerformanceCsv(csv?: string | null): PerformanceMetric[] {
  if (!csv?.trim()) return [];
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((line) => {
    const cells = parseLine(line);
    const row = Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
    const metricName = row.metric || row.metric_name || row.name || "Metric";
    const value = row.value || row.result || row.total || row.count || "";
    return {
      metricName,
      value,
      strategy: row.strategy,
      campaign: row.campaign,
      location: row.location,
      product: row.product,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      metadata: row,
    };
  });
}
