export type ConfluenceContextPage = {
  id: string;
  title: string;
  url?: string;
  excerpt: string;
};

function baseUrl() {
  return (process.env.CONFLUENCE_BASE_URL || "https://conversionia.atlassian.net").replace(/\/$/, "");
}

function email() {
  return process.env.CONFLUENCE_EMAIL || "";
}

function token() {
  return process.env.CONFLUENCE_API_TOKEN || "";
}

export function confluenceConfigured() {
  return Boolean(baseUrl() && email() && token());
}

function authHeader() {
  return `Basic ${Buffer.from(`${email()}:${token()}`).toString("base64")}`;
}

function htmlToText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function searchConfluenceContext(q: string, limit = 5) {
  if (!confluenceConfigured() || !q.trim()) return { count: 0, pages: [] as ConfluenceContextPage[] };
  const space = process.env.CONFLUENCE_SPACE_KEY || "AC";
  const cql = encodeURIComponent(`space="${space}" AND text ~ "${q.replace(/"/g, '\\"')}"`);
  const path = `/wiki/rest/api/content/search?cql=${cql}&limit=${Math.max(1, Math.min(limit, 10))}&expand=body.storage,_links`;
  const res = await fetch(`${baseUrl()}${path}`, {
    headers: { Authorization: authHeader(), Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Confluence API ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const data = (await res.json()) as {
    results?: Array<{
      id: string;
      title: string;
      body?: { storage?: { value?: string } };
      _links?: { webui?: string };
    }>;
  };
  const pages = (data.results || []).map((p) => ({
    id: p.id,
    title: p.title,
    url: p._links?.webui ? `${baseUrl()}/wiki${p._links.webui}` : undefined,
    excerpt: htmlToText(p.body?.storage?.value || "").slice(0, 800),
  }));
  return { count: pages.length, pages };
}
