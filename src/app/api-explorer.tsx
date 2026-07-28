"use client";

import { useMemo, useState } from "react";

export type ApiParam = {
  name: string;
  in: "path" | "query";
  required?: boolean;
  type?: string;
  placeholder?: string;
  defaultValue?: string;
  options?: string[];
};

export type Endpoint = {
  id: string;
  method: "GET" | "POST";
  path: string;
  title: string;
  description: string;
  group: string;
  response: string;
  params?: ApiParam[];
  body?: string;
  caution?: string;
  binary?: boolean;
};

type ExplorerProps = {
  appName: string;
  eyebrow: string;
  description: string;
  version: string;
  productionUrl: string;
  localUrl: string;
  accent: string;
  endpoints: Endpoint[];
};

const methodOrder = { GET: 0, POST: 1 };

function endpointUrl(baseUrl: string, endpoint: Endpoint, values: Record<string, string>) {
  let path = endpoint.path;
  endpoint.params
    ?.filter((param) => param.in === "path")
    .forEach((param) => {
      path = path.replace(`{${param.name}}`, encodeURIComponent(values[param.name] || `{${param.name}}`));
    });
  const query = new URLSearchParams();
  endpoint.params
    ?.filter((param) => param.in === "query")
    .forEach((param) => {
      const value = values[param.name];
      if (value !== undefined && value !== "") query.set(param.name, value);
    });
  return `${baseUrl.replace(/\/$/, "")}${path}${query.size ? `?${query.toString()}` : ""}`;
}

export default function ApiExplorer(props: ExplorerProps) {
  const [selectedId, setSelectedId] = useState(props.endpoints[0]?.id || "");
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("All endpoints");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [baseMode, setBaseMode] = useState<"current" | "production" | "local" | "custom">("current");
  const [customBase, setCustomBase] = useState("");
  const [values, setValues] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(
      props.endpoints.map((endpoint) => [
        endpoint.id,
        Object.fromEntries(endpoint.params?.map((param) => [param.name, param.defaultValue || ""]) || []),
      ]),
    ),
  );
  const [bodies, setBodies] = useState<Record<string, string>>(() =>
    Object.fromEntries(props.endpoints.map((endpoint) => [endpoint.id, endpoint.body || ""])),
  );
  const [result, setResult] = useState<{
    endpointId: string;
    status: number;
    statusText: string;
    duration: number;
    body: string;
    contentType: string;
  } | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const groups = useMemo(
    () => ["All endpoints", ...Array.from(new Set(props.endpoints.map((endpoint) => endpoint.group)))],
    [props.endpoints],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return props.endpoints
      .filter((endpoint) => group === "All endpoints" || endpoint.group === group)
      .filter(
        (endpoint) =>
          !query ||
          `${endpoint.method} ${endpoint.path} ${endpoint.title} ${endpoint.description}`
            .toLowerCase()
            .includes(query),
      )
      .sort((a, b) => methodOrder[a.method] - methodOrder[b.method]);
  }, [group, props.endpoints, search]);
  const endpoint = props.endpoints.find((item) => item.id === selectedId) || filtered[0] || props.endpoints[0];

  const currentOrigin =
    typeof window === "undefined" ? props.localUrl : window.location.origin;
  const baseUrl =
    baseMode === "production"
      ? props.productionUrl
      : baseMode === "local"
        ? props.localUrl
        : baseMode === "custom"
          ? customBase || currentOrigin
          : currentOrigin;
  const requestUrl = endpoint ? endpointUrl(baseUrl, endpoint, values[endpoint.id] || {}) : baseUrl;

  function updateValue(name: string, value: string) {
    setValues((current) => ({
      ...current,
      [endpoint.id]: { ...(current[endpoint.id] || {}), [name]: value },
    }));
  }

  function makeCurl() {
    if (!endpoint) return "";
    const headers = [`-H "Authorization: Bearer ${token || "<your-token>"}"`];
    if (endpoint.method === "POST") headers.push('-H "Content-Type: application/json"');
    const body = endpoint.method === "POST" ? ` \\\n  --data '${bodies[endpoint.id] || "{}"}'` : "";
    return `curl --request ${endpoint.method} \\\n  '${requestUrl}' \\\n  ${headers.join(" \\\n  ")}${body}`;
  }

  async function copyCurl() {
    await navigator.clipboard.writeText(makeCurl());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function runRequest() {
    if (!endpoint) return;
    const missingPath = endpoint.params?.find(
      (param) => param.in === "path" && param.required && !values[endpoint.id]?.[param.name],
    );
    if (missingPath) {
      setResult({
        endpointId: endpoint.id,
        status: 0,
        statusText: "INPUT REQUIRED",
        duration: 0,
        contentType: "text/plain",
        body: `Enter a value for the required path parameter “${missingPath.name}”.`,
      });
      return;
    }

    setRunning(true);
    setResult(null);
    const started = performance.now();
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      if (endpoint.method === "POST") headers["Content-Type"] = "application/json";
      const response = await fetch(requestUrl, {
        method: endpoint.method,
        headers,
        body: endpoint.method === "POST" ? bodies[endpoint.id] || "{}" : undefined,
      });
      const contentType = response.headers.get("content-type") || "";
      let body: string;
      if (endpoint.binary && response.ok) {
        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = downloadUrl;
        const disposition = response.headers.get("content-disposition") || "";
        const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
        const quotedName = disposition.match(/filename="([^"]+)"/i)?.[1];
        anchor.download = encodedName
          ? decodeURIComponent(encodedName)
          : quotedName || `conversion-artifact-${Date.now()}`;
        anchor.click();
        URL.revokeObjectURL(downloadUrl);
        body = `Downloaded ${blob.size.toLocaleString()} bytes.`;
      } else {
        const text = await response.text();
        try {
          body = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          body = text || "(empty response)";
        }
      }
      setResult({
        endpointId: endpoint.id,
        status: response.status,
        statusText: response.statusText,
        duration: Math.round(performance.now() - started),
        contentType,
        body,
      });
    } catch (error) {
      setResult({
        endpointId: endpoint.id,
        status: 0,
        statusText: "REQUEST FAILED",
        duration: Math.round(performance.now() - started),
        contentType: "text/plain",
        body: error instanceof Error ? error.message : "Unknown network error",
      });
    } finally {
      setRunning(false);
    }
  }

  if (!endpoint) return null;

  const currentResult = result?.endpointId === endpoint.id ? result : null;
  const requiredCount = endpoint.params?.filter((param) => param.required).length || 0;

  return (
    <main className="explorer" style={{ "--accent": props.accent } as React.CSSProperties}>
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-logo"><img src="/conversion-logo.svg" alt="Conversion Interactive Agency" /></span>
        </a>
        <div className="top-actions">
          <nav aria-label="Primary navigation">
            <a className="active" href="/">API Explorer</a>
            <a href="/reports">Reports</a>
            <a href="/instructions">Setup</a>
            <a href="/privacy">Privacy</a>
            <a href="/usage">Responsible Use</a>
          </nav>
          <div className="top-meta">
            <span className="live-dot" /> API ONLINE
            <span className="divider" />
            v{props.version}
          </div>
        </div>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">{props.eyebrow}</p>
          <h1>{props.appName}</h1>
          <p className="hero-copy">{props.description}</p>
        </div>
        <div className="hero-stats">
          <div><strong>{props.endpoints.length}</strong><span>ENDPOINTS</span></div>
          <div><strong>{groups.length - 1}</strong><span>GROUPS</span></div>
          <div><strong>Bearer</strong><span>AUTH TYPE</span></div>
        </div>
      </section>

      <section className="connection-card">
        <div className="connection-title">
          <span className="connection-icon">↗</span>
          <div><strong>Connection</strong><span>Choose a target and add your action secret</span></div>
        </div>
        <label>
          <span>ENVIRONMENT</span>
          <select value={baseMode} onChange={(event) => setBaseMode(event.target.value as typeof baseMode)}>
            <option value="current">Current origin</option>
            <option value="production">Production</option>
            <option value="local">Local development</option>
            <option value="custom">Custom URL</option>
          </select>
        </label>
        {baseMode === "custom" && (
          <label className="custom-url">
            <span>BASE URL</span>
            <input value={customBase} onChange={(event) => setCustomBase(event.target.value)} placeholder="https://api.example.com" />
          </label>
        )}
        <label className="token-field">
          <span>BEARER TOKEN</span>
          <div>
            <input
              type={showToken ? "text" : "password"}
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="GPT_ACTION_SECRET"
              autoComplete="off"
            />
            <button type="button" onClick={() => setShowToken((value) => !value)}>{showToken ? "HIDE" : "SHOW"}</button>
          </div>
        </label>
        <p className="memory-note">Stored in memory only • cleared on refresh</p>
      </section>

      <section className="workspace">
        <aside className="catalog">
          <div className="catalog-head">
            <div>
              <p className="section-label">API REFERENCE</p>
              <h2>Endpoints</h2>
            </div>
            <span>{filtered.length}/{props.endpoints.length}</span>
          </div>
          <div className="search-box">
            <span>⌕</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search endpoints" />
            <kbd>⌘ K</kbd>
          </div>
          <div className="group-tabs">
            {groups.map((item) => (
              <button key={item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="endpoint-list">
            {filtered.map((item) => (
              <button
                key={item.id}
                className={`endpoint-row ${item.id === endpoint.id ? "selected" : ""}`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className={`method ${item.method.toLowerCase()}`}>{item.method}</span>
                <span className="endpoint-summary"><strong>{item.title}</strong><small>{item.path}</small></span>
                <span className="chevron">›</span>
              </button>
            ))}
            {!filtered.length && <p className="empty-list">No endpoints match your search.</p>}
          </div>
        </aside>

        <article className="request-panel">
          <div className="endpoint-heading">
            <div className={`method large ${endpoint.method.toLowerCase()}`}>{endpoint.method}</div>
            <div>
              <p className="section-label">{endpoint.group}</p>
              <h2>{endpoint.title}</h2>
            </div>
          </div>
          <p className="endpoint-description">{endpoint.description}</p>
          <div className="path-bar"><span>{endpoint.method}</span><code>{endpoint.path}</code></div>
          {endpoint.caution && <div className="caution"><strong>! &nbsp;Heads up</strong><span>{endpoint.caution}</span></div>}

          <div className="request-section">
            <div className="request-section-head">
              <h3>Request</h3>
              <span>{requiredCount ? `${requiredCount} REQUIRED` : "NO REQUIRED PARAMETERS"}</span>
            </div>
            {endpoint.params?.length ? (
              <div className="param-grid">
                {endpoint.params.map((param) => (
                  <label key={param.name}>
                    <span>
                      <b>{param.name}</b>
                      <i>{param.in} · {param.type || "string"}</i>
                      {param.required && <em>required</em>}
                    </span>
                    {param.options ? (
                      <select value={values[endpoint.id]?.[param.name] || ""} onChange={(event) => updateValue(param.name, event.target.value)}>
                        <option value="">Not set</option>
                        {param.options.map((option) => <option key={option}>{option}</option>)}
                      </select>
                    ) : (
                      <input
                        value={values[endpoint.id]?.[param.name] || ""}
                        onChange={(event) => updateValue(param.name, event.target.value)}
                        placeholder={param.placeholder || `Enter ${param.name}`}
                      />
                    )}
                  </label>
                ))}
              </div>
            ) : (
              <div className="no-params"><span>✓</span><div><strong>Ready to send</strong><small>This endpoint has no path or query parameters.</small></div></div>
            )}
            {endpoint.method === "POST" && (
              <label className="body-editor">
                <span><b>JSON BODY</b><i>application/json</i></span>
                <textarea value={bodies[endpoint.id] || ""} onChange={(event) => setBodies((current) => ({ ...current, [endpoint.id]: event.target.value }))} spellCheck={false} />
              </label>
            )}
          </div>

          <div className="send-bar">
            <div><span>REQUEST URL</span><code>{requestUrl}</code></div>
            <button className="copy-button" onClick={copyCurl}>{copied ? "COPIED" : "COPY cURL"}</button>
            <button className="send-button" onClick={runRequest} disabled={running}>
              {running ? <span className="spinner" /> : "▶"} {running ? "RUNNING" : endpoint.binary ? "RUN & DOWNLOAD" : "SEND REQUEST"}
            </button>
          </div>

          <div className="response-section">
            <div className="response-head">
              <h3>Response</h3>
              {currentResult && (
                <div>
                  <span className={`status-pill ${currentResult.status >= 200 && currentResult.status < 300 ? "success" : "error"}`}>
                    {currentResult.status || "—"} {currentResult.statusText}
                  </span>
                  <span>{currentResult.duration} ms</span>
                  {currentResult.contentType && <span>{currentResult.contentType.split(";")[0]}</span>}
                </div>
              )}
            </div>
            <pre className={currentResult ? "" : "placeholder-response"}>
              {currentResult?.body || `// Send a request to inspect the live response.\n// Expected: ${endpoint.response}`}
            </pre>
          </div>
        </article>
      </section>

      <footer>
        <span>CONVERSION INTERACTIVE API REFERENCE</span>
        <span>OpenAPI source: <code>docs/openapi-actions.yaml</code></span>
      </footer>
    </main>
  );
}
