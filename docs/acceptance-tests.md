# Acceptance Tests - Status Sheets

1. Diagnostics: `getDiagnostics` returns `ok: true`, database readiness, Jira, Outlook, Confluence, and XLSX flags.
2. Create run: create a report for a test client with report date, period start/end, Jira query, Outlook query, and CSV metrics.
3. Generate run: fixture Jira + Outlook evidence produces grouped rows under Items with Conversion, Items with Client, Items to Keep on Radar, and Items Completed.
4. Download: generated report returns an `.xlsx` response with the expected Excel MIME type.
5. Progress: after one completed run, `getClientProgress` returns prior status items and recommendations.
6. Failure mode: missing Outlook credentials causes generation to fail unless fixture Outlook messages are present.
7. Performance mode: missing CSV does not invent metrics and records the limitation in recommendations.
