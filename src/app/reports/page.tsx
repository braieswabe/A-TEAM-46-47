import ReportGallery from "./gallery";

export const metadata = {
  title: "Private Status Report Gallery | Conversion",
  description: "Authenticated previews and downloads for Conversion client status reports.",
};

export default function ReportsPage() {
  return (
    <main className="gallery-page" style={{ "--accent": "#E36A22" } as React.CSSProperties}>
      <header className="topbar">
        <a className="brand" href="/"><span className="brand-logo"><img src="/conversion-logo.svg" alt="Conversion Interactive Agency" /></span></a>
        <div className="top-actions"><nav aria-label="Primary navigation">
          <a href="/">API Explorer</a><a className="active" href="/reports">Reports</a><a href="/instructions">Setup</a><a href="/privacy">Privacy</a><a href="/usage">Responsible Use</a>
        </nav></div>
      </header>
      <section className="gallery-hero"><p className="eyebrow">Authenticated reporting workspace</p><h1>Status Reports</h1><p>Review evidence counts, warnings, branded previews, generated files, and Outlook drafts. Binary files and copied source excerpts expire after 30 days.</p></section>
      <ReportGallery />
    </main>
  );
}
