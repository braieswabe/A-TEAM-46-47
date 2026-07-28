"use client";

import { FormEvent, useEffect, useState } from "react";

type ReportFile = {
  id: string;
  kind: string;
  fileName: string;
  sizeBytes: number;
  expired: boolean;
  downloadPath: string;
  previewPath?: string | null;
};
type Report = {
  id: string;
  clientName: string;
  reportDate: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  sourceCounts: Record<string, number>;
  evidenceSummary: { warnings?: string[] };
  files: ReportFile[];
  latestDraft?: { webLink?: string; status: string } | null;
};

export default function ReportGallery() {
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [password, setPassword] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const session = await fetch("/api/dashboard/session").then((response) => response.json());
    setConfigured(session.configured);
    setAuthenticated(session.authenticated);
    if (session.authenticated) {
      const response = await fetch("/api/dashboard/reports");
      const data = await response.json();
      if (response.ok) setReports(data.reports || []);
      else setError(data.error || "Unable to load reports");
    }
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/dashboard/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error || "Unable to sign in");
      return;
    }
    setPassword("");
    await load();
  }

  if (loading) return <div className="gallery-state">Loading secure reports…</div>;
  if (!configured) return <div className="gallery-state">Set <code>DASHBOARD_ACCESS_SECRET</code> to enable the private gallery.</div>;
  if (!authenticated) return (
    <form className="gallery-login" onSubmit={signIn}>
      <p className="eyebrow">Private workspace</p>
      <h2>Open the report gallery.</h2>
      <p>Use the separate dashboard access secret. The GPT Action secret is never stored in this browser.</p>
      <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Dashboard access secret" autoComplete="current-password" />
      <button type="submit">OPEN REPORTS</button>
      {error && <p className="gallery-error">{error}</p>}
    </form>
  );

  return (
    <section className="report-grid">
      {reports.length === 0 && <div className="gallery-state">No status report runs yet.</div>}
      {reports.map((report) => {
        const preview = report.files.find((file) => file.kind === "png" && !file.expired);
        return (
          <article className="report-card" key={report.id}>
            <div className="report-preview">
              {preview?.previewPath
                ? <img src={preview.previewPath} alt={`${report.clientName} status report preview`} />
                : <span>No active preview</span>}
            </div>
            <div className="report-body">
              <div><span className={`gallery-status ${report.status}`}>{report.status}</span><small>{report.reportDate}</small></div>
              <h2>{report.clientName}</h2>
              <p>{report.periodStart} → {report.periodEnd}</p>
              <div className="source-counts">
                {Object.entries(report.sourceCounts || {}).map(([name, count]) => <span key={name}><b>{count}</b>{name}</span>)}
              </div>
              {(report.evidenceSummary?.warnings || []).length > 0 && (
                <div className="report-warning">{report.evidenceSummary.warnings!.join(" · ")}</div>
              )}
              <div className="gallery-files">
                {report.files.map((file) => file.expired
                  ? <span key={file.id}>{file.kind.toUpperCase()} · expired</span>
                  : <a key={file.id} href={file.downloadPath}>{file.kind.toUpperCase()} <small>{Math.ceil(file.sizeBytes / 1024)} KB</small> ↧</a>)}
              </div>
              {report.latestDraft?.webLink
                ? <a className="draft-link" href={report.latestDraft.webLink} target="_blank" rel="noreferrer">OPEN OUTLOOK DRAFT ↗</a>
                : <span className="draft-pending">No Outlook draft created</span>}
            </div>
          </article>
        );
      })}
    </section>
  );
}
