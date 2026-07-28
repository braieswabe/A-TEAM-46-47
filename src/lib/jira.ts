export type JiraIssueSummary = {
  id: string;
  key: string;
  url: string;
  summary: string;
  status?: string;
  assignee?: string;
  labels: string[];
  issueType?: string;
  project?: string;
  updated?: string;
  descriptionText?: string;
};

type JiraSearchResponse = { issues?: JiraIssue[] };

type JiraIssue = {
  id: string;
  key: string;
  fields?: {
    summary?: string;
    status?: { name?: string };
    assignee?: { displayName?: string };
    labels?: string[];
    issuetype?: { name?: string };
    project?: { key?: string; name?: string };
    updated?: string;
    duedate?: string;
    description?: unknown;
  };
};

function atlassianBaseUrl() {
  return (
    process.env.JIRA_BASE_URL ||
    process.env.ATLASSIAN_BASE_URL ||
    process.env.CONFLUENCE_BASE_URL ||
    "https://conversionia.atlassian.net"
  ).replace(/\/$/, "");
}

function jiraEmail() {
  return process.env.JIRA_EMAIL || process.env.CONFLUENCE_EMAIL || "";
}

function jiraToken() {
  return process.env.JIRA_API_TOKEN || process.env.CONFLUENCE_API_TOKEN || "";
}

export function jiraConfigured() {
  return Boolean(atlassianBaseUrl() && jiraEmail() && jiraToken());
}

function authHeader() {
  return `Basic ${Buffer.from(`${jiraEmail()}:${jiraToken()}`).toString("base64")}`;
}

function textFromAdf(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const current = node as { text?: unknown; content?: unknown };
  const ownText = typeof current.text === "string" ? current.text : "";
  const children = Array.isArray(current.content)
    ? current.content.map(textFromAdf).filter(Boolean).join(" ")
    : "";
  return `${ownText} ${children}`.replace(/\s+/g, " ").trim();
}

function safeJqlText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function projectKeys() {
  return (process.env.JIRA_PROJECT_KEYS || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

function issueToSummary(issue: JiraIssue): JiraIssueSummary {
  const fields = issue.fields || {};
  return {
    id: issue.id,
    key: issue.key,
    url: `${atlassianBaseUrl()}/browse/${issue.key}`,
    summary: fields.summary || issue.key,
    status: fields.status?.name,
    assignee: fields.assignee?.displayName,
    labels: fields.labels || [],
    issueType: fields.issuetype?.name,
    project: fields.project?.key || fields.project?.name,
    updated: fields.updated,
    descriptionText: textFromAdf(fields.description).slice(0, 4000),
  };
}

async function jiraGet<T>(path: string): Promise<T> {
  if (!jiraConfigured()) throw new Error("Jira credentials are not configured");
  const res = await fetch(`${atlassianBaseUrl()}${path}`, {
    headers: { Authorization: authHeader(), Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Jira API ${res.status}: ${(await res.text()).slice(0, 500)}`);
  return (await res.json()) as T;
}

export async function searchJiraIssues(options: {
  q: string;
  project?: string | null;
  status?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  limit?: number;
}) {
  const limit = Math.max(1, Math.min(options.limit || 50, 100));
  const clauses: string[] = [];
  const projects = options.project ? [options.project] : projectKeys();
  if (projects.length === 1) clauses.push(`project = "${safeJqlText(projects[0])}"`);
  else if (projects.length > 1) {
    clauses.push(`project in (${projects.map((p) => `"${safeJqlText(p)}"`).join(",")})`);
  }
  if (options.status) clauses.push(`status = "${safeJqlText(options.status)}"`);
  if (options.startDate) clauses.push(`updated >= "${safeJqlText(options.startDate)}"`);
  if (options.endDate) clauses.push(`updated <= "${safeJqlText(options.endDate)}"`);
  if (options.q.trim()) clauses.push(`text ~ "${safeJqlText(options.q.trim())}"`);
  const jql = `${clauses.join(" AND ") || "order by updated DESC"}${
    clauses.length ? " ORDER BY updated DESC" : ""
  }`;
  const qs = new URLSearchParams({
    jql,
    maxResults: String(limit),
    fields: "summary,status,assignee,labels,description,updated,duedate,issuetype,project",
  });
  const data = await jiraGet<JiraSearchResponse>(`/rest/api/3/search/jql?${qs}`);
  return { jql, count: data.issues?.length || 0, issues: (data.issues || []).map(issueToSummary) };
}
