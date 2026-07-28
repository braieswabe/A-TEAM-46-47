const productionUrl = "https://conversion-status-sheets-gpt.vercel.app";

export const metadata = {
  title: "Privacy Policy | Conversion Status Sheets GPT",
  description: "Privacy policy for the Conversion Status Sheets Custom GPT Actions API.",
};

export default function PrivacyPage() {
  return (
    <main className="policy-page" style={{ "--accent": "#E36A22" } as React.CSSProperties}>
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-logo"><img src="/conversion-logo.svg" alt="Conversion Interactive Agency" /></span>
        </a>
        <div className="top-actions">
          <nav aria-label="Primary navigation">
            <a href="/">API Explorer</a>
            <a href="/reports">Reports</a>
            <a href="/instructions">Setup</a>
            <a className="active" href="/privacy">Privacy</a>
            <a href="/usage">Responsible Use</a>
          </nav>
          <a className="schema-link" href="/openapi.yaml" target="_blank">OPEN SCHEMA ↗</a>
        </div>
      </header>

      <section className="policy-hero">
        <p className="eyebrow">Custom GPT Actions privacy</p>
        <h1>Conversion Status Sheets GPT Privacy Policy.</h1>
        <p>Last updated: July 29, 2026</p>
      </section>

      <article className="policy-content">
        <section>
          <h2>Scope</h2>
          <p>This policy applies to the Conversion Status Sheets GPT Actions API hosted at <code>{productionUrl}</code>. It covers data sent by a Custom GPT when users ask it to create, generate, retrieve, or download status sheet report runs.</p>
        </section>

        <section>
          <h2>Information Processed</h2>
          <p>The API may process prompts, client names, client IDs, report dates, reporting periods, Jira and Outlook search inputs, Confluence results, performance CSV content, meeting or note-tracker text, recipient addresses for Outlook drafts, report identifiers, and generated report metadata. The bearer action secret is processed only to authenticate requests.</p>
        </section>

        <section>
          <h2>How Information Is Used</h2>
          <p>Information is used to create report runs, fetch and classify supporting evidence, generate PNG, PDF, DOCX, and XLSX reports, create review-only Outlook drafts, provide private downloads, and retrieve client progress history for authorized users.</p>
        </section>

        <section>
          <h2>Storage And Retention</h2>
          <p>Report runs, generated-file metadata, client records, status summaries, delivery-draft metadata, and copied source excerpts may be stored in the configured database. Generated binary content and copied source excerpts expire after 30 days; non-sensitive report metadata and audit history may remain.</p>
        </section>

        <section>
          <h2>Third Parties</h2>
          <p>This API is designed for use by OpenAI Custom GPT Actions. It may connect to configured services such as Jira, Microsoft Graph or Outlook, hosting, database, and observability providers. Data sent through ChatGPT is also subject to OpenAI&apos;s applicable terms and privacy practices.</p>
        </section>

        <section>
          <h2>Security</h2>
          <p>Requests require bearer-token authentication through <code>GPT_ACTION_SECRET</code>. Integration credentials and API secrets must stay in deployment environment variables and must not be placed in GPT instructions, uploaded files, or public repositories.</p>
        </section>

        <section>
          <h2>User Choices</h2>
          <p>Do not submit confidential, regulated, or personal data unless the deployment owner has approved that use. For removal or correction of saved report data, contact the repository or deployment owner responsible for this API.</p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>For privacy, access, correction, or deletion requests, use the <a href="https://conversionia.com/" target="_blank" rel="noreferrer">Conversion contact page</a> and reference this policy URL: <code>{productionUrl}/privacy</code>.</p>
        </section>
      </article>
    </main>
  );
}
