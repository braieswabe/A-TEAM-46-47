export type OutlookMessageSummary = {
  id: string;
  subject: string;
  from?: string;
  receivedDateTime?: string;
  bodyPreview?: string;
  webLink?: string;
};

type GraphTokenResponse = { access_token?: string; error_description?: string };
type GraphMessagesResponse = { value?: GraphMessage[] };
type GraphMessage = {
  id: string;
  subject?: string;
  from?: { emailAddress?: { name?: string; address?: string } };
  receivedDateTime?: string;
  bodyPreview?: string;
  webLink?: string;
};

export function outlookConfigured() {
  return Boolean(
    process.env.MICROSOFT_GRAPH_TENANT_ID &&
      process.env.MICROSOFT_GRAPH_CLIENT_ID &&
      process.env.MICROSOFT_GRAPH_CLIENT_SECRET &&
      process.env.OUTLOOK_USER_ID,
  );
}

async function getGraphToken() {
  if (!outlookConfigured()) throw new Error("Microsoft Graph Outlook credentials are not configured");
  const tenant = process.env.MICROSOFT_GRAPH_TENANT_ID!;
  const body = new URLSearchParams({
    client_id: process.env.MICROSOFT_GRAPH_CLIENT_ID!,
    client_secret: process.env.MICROSOFT_GRAPH_CLIENT_SECRET!,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = (await res.json()) as GraphTokenResponse;
  if (!res.ok || !data.access_token) {
    throw new Error(`Graph token error ${res.status}: ${data.error_description || "unknown error"}`);
  }
  return data.access_token;
}

export type DraftAttachment = {
  name: string;
  contentType: string;
  contentBase64: string;
  inline?: boolean;
  contentId?: string;
};

export async function createOutlookDraft(options: {
  to: string[];
  cc?: string[];
  subject: string;
  htmlBody: string;
  attachments: DraftAttachment[];
}) {
  const token = await getGraphToken();
  const user = encodeURIComponent(process.env.OUTLOOK_USER_ID!);
  const response = await fetch(`https://graph.microsoft.com/v1.0/users/${user}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      subject: options.subject,
      body: { contentType: "HTML", content: options.htmlBody },
      toRecipients: options.to.map((address) => ({ emailAddress: { address } })),
      ccRecipients: (options.cc || []).map((address) => ({ emailAddress: { address } })),
      attachments: options.attachments.map((attachment) => ({
        "@odata.type": "#microsoft.graph.fileAttachment",
        name: attachment.name,
        contentType: attachment.contentType,
        contentBytes: attachment.contentBase64,
        isInline: Boolean(attachment.inline),
        contentId: attachment.contentId,
      })),
    }),
  });
  if (!response.ok) throw new Error(`Graph draft API ${response.status}: ${(await response.text()).slice(0, 500)}`);
  return response.json() as Promise<{ id: string; webLink?: string; subject?: string }>;
}

function escapeOData(value: string) {
  return value.replace(/'/g, "''");
}

export async function searchOutlookMessages(options: {
  q: string;
  startDate?: string | null;
  endDate?: string | null;
  limit?: number;
}) {
  const token = await getGraphToken();
  const limit = Math.max(1, Math.min(options.limit || 25, 50));
  const user = encodeURIComponent(process.env.OUTLOOK_USER_ID!);
  const filters: string[] = [];
  if (options.startDate) filters.push(`receivedDateTime ge ${options.startDate}T00:00:00Z`);
  if (options.endDate) filters.push(`receivedDateTime le ${options.endDate}T23:59:59Z`);
  if (options.q.trim()) {
    const q = escapeOData(options.q.trim());
    filters.push(`contains(subject,'${q}') or contains(bodyPreview,'${q}')`);
  }
  const params = new URLSearchParams({
    $top: String(limit),
    $orderby: "receivedDateTime desc",
    $select: "id,subject,from,receivedDateTime,bodyPreview,webLink",
  });
  if (filters.length) params.set("$filter", filters.join(" and "));
  const res = await fetch(`https://graph.microsoft.com/v1.0/users/${user}/messages?${params}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Graph messages API ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const data = (await res.json()) as GraphMessagesResponse;
  return {
    count: data.value?.length || 0,
    messages: (data.value || []).map((m) => ({
      id: m.id,
      subject: m.subject || "(no subject)",
      from: m.from?.emailAddress?.address || m.from?.emailAddress?.name,
      receivedDateTime: m.receivedDateTime,
      bodyPreview: m.bodyPreview,
      webLink: m.webLink,
    })),
  };
}
