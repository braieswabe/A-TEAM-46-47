# Conversion Status Sheets GPT

ChatGPT Enterprise Custom GPT + Vercel/Neon backend for weekly client status sheet generation.

The API generates `.xlsx` status reports from Jira issues, Outlook email evidence, optional CSV performance metrics, and Confluence process/product context.

## Quick start

```bash
cp .env.example .env.local
# set DATABASE_URL and GPT_ACTION_SECRET
# set Jira, Outlook, and Confluence credentials when ready

npm install
npm run dev   # http://localhost:3102
```

Health: `GET /api/health` without auth.

Authenticated Actions require:

```bash
Authorization: Bearer $GPT_ACTION_SECRET
```

## Actions

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/diagnostics` | Check DB, Jira, Outlook, Confluence, XLSX readiness |
| POST | `/api/report-runs` | Create a report run |
| GET | `/api/report-runs/{id}` | Load run, sources, items, recommendations, generated file metadata |
| POST | `/api/report-runs/{id}/generate` | Fetch evidence, classify rows, generate workbook |
| GET | `/api/report-runs/{id}/download` | Download generated `.xlsx` |
| GET | `/api/clients/{clientId}/progress` | Review historical progress for a client |

## ChatGPT setup

1. Create a Custom GPT in ChatGPT Enterprise.
2. Paste instructions from [`docs/gpt-instructions.md`](docs/gpt-instructions.md).
3. Import Actions from [`docs/openapi-actions.yaml`](docs/openapi-actions.yaml), updating the server URL after deploy.
4. Auth: API Key -> Bearer token = `GPT_ACTION_SECRET`.

## Neon / Vercel

Set these values in `.env.local` and Vercel project env. Do not commit secrets.

```bash
DATABASE_URL=<status-sheets-neon-url>
GPT_ACTION_SECRET=<status-sheets-secret>
JIRA_BASE_URL=https://conversionia.atlassian.net
JIRA_EMAIL=<atlassian-email>
JIRA_API_TOKEN=<atlassian-api-token>
CONFLUENCE_BASE_URL=https://conversionia.atlassian.net
CONFLUENCE_EMAIL=<atlassian-email>
CONFLUENCE_API_TOKEN=<same-rotated-atlassian-token>
CONFLUENCE_SPACE_KEY=AC
MICROSOFT_GRAPH_TENANT_ID=<tenant-id>
MICROSOFT_GRAPH_CLIENT_ID=<app-client-id>
MICROSOFT_GRAPH_CLIENT_SECRET=<app-client-secret>
OUTLOOK_USER_ID=<mailbox-user-principal-name>
```

Then:

```bash
npm run db:push
npm run build
```

## Notes

- Jira + Outlook are required evidence for production report generation.
- Performance metrics are accepted as CSV text in the report-run request.
- Generated workbooks are stored in Neon as base64 for reliable download from serverless deployments.
