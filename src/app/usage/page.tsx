export const metadata = {
  title: "Responsible Use | Conversion Status Sheets GPT",
  description: "Responsible-use guidance for the Conversion Status Sheets Custom GPT.",
};

export default function UsagePage() {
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
            <a href="/privacy">Privacy</a>
            <a className="active" href="/usage">Responsible Use</a>
          </nav>
        </div>
      </header>
      <section className="policy-hero">
        <p className="eyebrow">Operational policy</p>
        <h1>Responsible Use.</h1>
        <p>Effective July 29, 2026</p>
      </section>
      <article className="policy-content">
        <section><h2>Authorized Purpose</h2><p>Use this internal assistant to prepare evidence-backed client status reports from approved Jira, Outlook, Confluence, performance, meeting, and note-tracker sources.</p></section>
        <section><h2>Evidence And Accuracy</h2><p>Every factual status item must be traceable to a source. The GPT must distinguish sourced facts, calculated observations, and recommendations, and must disclose missing or unavailable sources.</p></section>
        <section><h2>Human Review</h2><p>Generated PNG, PDF, DOCX, and XLSX reports require review for client accuracy, confidentiality, accessibility, and appropriate recommendations. Outlook delivery always stops at a draft and must be reviewed before a person sends it.</p></section>
        <section><h2>Restricted Information</h2><p>Do not submit regulated, highly confidential, credential, payment, health, or government-identifier data unless Conversion has explicitly approved the workflow and controls.</p></section>
        <section><h2>Retention</h2><p>Generated binary artifacts and copied source excerpts expire after 30 days. Non-sensitive report metadata, source counts, status summaries, and audit history may remain for progress reporting.</p></section>
        <section><h2>Questions Or Requests</h2><p>Use the <a href="https://conversionia.com/" target="_blank" rel="noreferrer">Conversion contact page</a> for privacy, access, correction, or deletion requests.</p></section>
      </article>
    </main>
  );
}
