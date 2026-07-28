"use client";

import { useState } from "react";

export type SetupGuideProps = {
  appName: string;
  shortName: string;
  description: string;
  productionUrl: string;
  accent: string;
  environment: { name: string; required: boolean; purpose: string }[];
  instructions: string;
  knowledgeBase: {
    recommendedFiles: string[];
    requiredDetails: string[];
    doNotUpload: string[];
    readinessPrompt: string;
    maintenanceNote: string;
  };
  starters: string[];
  tests: { prompt: string; expected: string }[];
};

function CopyButton({ value, label = "COPY" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }
  return <button className="guide-copy" onClick={copy}>{copied ? "COPIED ✓" : label}</button>;
}

export default function SetupGuide(props: SetupGuideProps) {
  const schemaUrl = `${props.productionUrl}/openapi.yaml`;
  const healthUrl = `${props.productionUrl}/api/health`;
  const privacyUrl = `${props.productionUrl}/privacy`;
  const usageUrl = `${props.productionUrl}/usage`;

  return (
    <main className="guide" style={{ "--accent": props.accent } as React.CSSProperties}>
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-logo"><img src="/conversion-logo.svg" alt="Conversion Interactive Agency" /></span>
        </a>
        <div className="top-actions">
          <nav aria-label="Primary navigation">
            <a href="/">API Explorer</a>
            <a href="/reports">Reports</a>
            <a className="active" href="/instructions">Setup Instructions</a>
            <a href="/privacy">Privacy</a>
            <a href="/usage">Responsible Use</a>
          </nav>
          <a className="schema-link" href="/openapi.yaml" target="_blank">OPEN SCHEMA ↗</a>
        </div>
      </header>

      <section className="guide-hero">
        <div>
          <p className="eyebrow">Custom GPT deployment guide</p>
          <h1>Connect {props.shortName}<br />to ChatGPT.</h1>
          <p>{props.description}</p>
        </div>
        <div className="guide-summary">
          <span>SETUP OVERVIEW</span>
          <ol>
            <li><b>01</b> Prepare the API</li>
            <li><b>02</b> Create the GPT</li>
            <li><b>03</b> Add instructions</li>
            <li><b>04</b> Add Knowledge</li>
            <li><b>05</b> Connect Actions</li>
            <li><b>06</b> Test and publish</li>
          </ol>
          <small>Estimated setup time: 15–25 minutes</small>
        </div>
      </section>

      <div className="guide-layout">
        <aside className="guide-toc">
          <p>ON THIS PAGE</p>
          <a href="#prerequisites"><span>01</span> Prerequisites</a>
          <a href="#deployment"><span>02</span> Prepare the API</a>
          <a href="#create"><span>03</span> Create the GPT</a>
          <a href="#profile"><span>04</span> Configure profile</a>
          <a href="#instructions"><span>05</span> Add instructions</a>
          <a href="#knowledge"><span>06</span> Add Knowledge</a>
          <a href="#actions"><span>07</span> Connect Actions</a>
          <a href="#test"><span>08</span> Test in Preview</a>
          <a href="#publish"><span>09</span> Publish safely</a>
          <a href="#troubleshooting"><span>10</span> Troubleshooting</a>
          <div className="toc-help">
            <strong>Need the endpoints?</strong>
            <span>Use the live console to test every API operation first.</span>
            <a href="/">OPEN API EXPLORER →</a>
          </div>
        </aside>

        <article className="guide-content">
          <section id="prerequisites" className="guide-section">
            <div className="step-number">01</div>
            <div>
              <p className="section-label">Before you begin</p>
              <h2>Prerequisites</h2>
              <p>Have these items ready before opening the GPT editor.</p>
              <div className="check-grid">
                <div><span>✓</span><p><b>ChatGPT access</b><small>A paid plan with permission to create or edit GPTs. Managed workspaces may restrict this permission.</small></p></div>
                <div><span>✓</span><p><b>Production deployment</b><small>A working HTTPS deployment of this repository at the production URL below.</small></p></div>
                <div><span>✓</span><p><b>Action secret</b><small>The exact server-side <code>GPT_ACTION_SECRET</code>. Never paste it into GPT instructions or Knowledge.</small></p></div>
                <div><span>✓</span><p><b>Allowed domain</b><small>Your workspace administrator must allow the production domain for GPT Actions.</small></p></div>
                <div><span>✓</span><p><b>Image Generation</b><small>Enable native image creation for requested visual reporting assets.</small></p></div>
                <div><span>✓</span><p><b>Code Interpreter &amp; Data Analysis</b><small>Enable file, chart, PDF, and document creation in ChatGPT.</small></p></div>
              </div>
              <div className="official-note">
                <strong>Current OpenAI behavior</strong>
                <p>A GPT can use either Apps or Actions, but not both at once. Actions are configured with authentication plus an OpenAPI JSON or YAML schema. Managed workspaces can restrict action domains.</p>
                <a href="https://help.openai.com/en/articles/9442513" target="_blank" rel="noreferrer">OpenAI: Configuring actions in GPTs ↗</a>
              </div>
            </div>
          </section>

          <section id="deployment" className="guide-section">
            <div className="step-number">02</div>
            <div>
              <p className="section-label">Backend readiness</p>
              <h2>Prepare the API</h2>
              <h3>2.1 Configure production environment variables</h3>
              <p>Add the following variables to the production deployment. Use separate secrets for separate repositories.</p>
              <div className="env-table">
                <div className="env-row env-head"><span>VARIABLE</span><span>NEED</span><span>PURPOSE</span></div>
                {props.environment.map((item) => (
                  <div className="env-row" key={item.name}>
                    <code>{item.name}</code>
                    <span className={item.required ? "required" : "optional"}>{item.required ? "REQUIRED" : "AS NEEDED"}</span>
                    <p>{item.purpose}</p>
                  </div>
                ))}
              </div>
              <div className="warning-card">
                <strong>SECRET SAFETY</strong>
                <p>Generate a long, random <code>GPT_ACTION_SECRET</code>. Store it only in the deployment environment and the Action authentication field. Do not commit it or include it in instructions.</p>
              </div>
              <h3>2.2 Verify the deployment</h3>
              <p>Open the public health check. It should return HTTP 200 with <code>&quot;ok&quot;: true</code>.</p>
              <div className="copy-line"><code>{healthUrl}</code><CopyButton value={healthUrl} /></div>
              <p>Then use <a href="/">the API Explorer</a> with your bearer token to run <code>GET /api/diagnostics</code>. Resolve any missing required integration before publishing.</p>
            </div>
          </section>

          <section id="create" className="guide-section">
            <div className="step-number">03</div>
            <div>
              <p className="section-label">ChatGPT builder</p>
              <h2>Create the GPT</h2>
              <ol className="detail-list">
                <li><span>1</span><p>On the web, open <a href="https://chatgpt.com/gpts/editor" target="_blank" rel="noreferrer">chatgpt.com/gpts/editor ↗</a>, or open the GPTs area and select <b>Create</b>.</p></li>
                <li><span>2</span><p>Switch to the direct configuration view in the editor. The exact tab label can vary as the builder evolves.</p></li>
                <li><span>3</span><p>Start with a new GPT. If <b>Apps</b> is enabled, turn it off so the <b>Actions</b> configuration is available.</p></li>
                <li><span>4</span><p>Keep the builder open in one tab and this guide open in another.</p></li>
              </ol>
            </div>
          </section>

          <section id="profile" className="guide-section">
            <div className="step-number">04</div>
            <div>
              <p className="section-label">Identity and discovery</p>
              <h2>Configure the profile</h2>
              <div className="profile-card">
                <img src="/conversion-logo.svg" alt="Conversion Interactive Agency logo" />
                <div>
                  <span>RECOMMENDED NAME</span>
                  <h3>{props.appName}</h3>
                  <p>{props.description}</p>
                </div>
              </div>
              <ol className="detail-list compact">
                <li><span>1</span><p>Upload the official Conversion logo shown above as the GPT image. <a href="/conversion-logo.svg" download>Download SVG ↧</a></p></li>
                <li><span>2</span><p>Set the name to <b>{props.appName}</b> and use the description above, shortened if the field requires it.</p></li>
                <li><span>3</span><p>Add these conversation starters:</p></li>
              </ol>
              <div className="starter-list">
                {props.starters.map((starter) => <div key={starter}><span>↗</span><p>{starter}</p><CopyButton value={starter} /></div>)}
              </div>
            </div>
          </section>

          <section id="instructions" className="guide-section">
            <div className="step-number">05</div>
            <div>
              <p className="section-label">Behavior and guardrails</p>
              <h2>Add the GPT instructions</h2>
              <p>Paste the complete block below into the GPT’s <b>Instructions</b> field. Keep the operation names unchanged because they map directly to the OpenAPI schema.</p>
              <div className="instruction-editor">
                <div><span>GPT INSTRUCTIONS · MARKDOWN</span><CopyButton value={props.instructions} label="COPY ALL" /></div>
                <pre>{props.instructions}</pre>
              </div>
              <div className="info-card">
                <strong>Knowledge files support the Actions</strong>
                <p>The live Actions are the source of truth. Add approved Knowledge files when the GPT needs setup guidance, examples, or reference material that is not available through the API.</p>
              </div>
            </div>
          </section>

          <section id="knowledge" className="guide-section">
            <div className="step-number">06</div>
            <div>
              <p className="section-label">Reference uploads</p>
              <h2>Add GPT Knowledge</h2>
              <p>Use the GPT Builder’s Knowledge area for approved reference material only. Keep live data, credentials, and private integrations in Actions and environment variables.</p>
              <div className="knowledge-grid">
                <div>
                  <h3>Recommended files</h3>
                  <ul>{props.knowledgeBase.recommendedFiles.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
                <div>
                  <h3>Details to add before publishing</h3>
                  <ul>{props.knowledgeBase.requiredDetails.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              </div>
              <div className="warning-card">
                <strong>Do not upload</strong>
                <p>{props.knowledgeBase.doNotUpload.join(" ")}</p>
              </div>
              <div className="schema-card knowledge-prompt">
                <span>KNOWLEDGE READINESS PROMPT</span>
                <code>{props.knowledgeBase.readinessPrompt}</code>
                <div><CopyButton value={props.knowledgeBase.readinessPrompt} label="COPY PROMPT" /></div>
              </div>
              <div className="info-card">
                <strong>Maintenance</strong>
                <p>{props.knowledgeBase.maintenanceNote}</p>
              </div>
            </div>
          </section>

          <section id="actions" className="guide-section">
            <div className="step-number">07</div>
            <div>
              <p className="section-label">API connection</p>
              <h2>Connect Custom Actions</h2>
              <ol className="detail-list">
                <li><span>1</span><p>In the GPT editor, find <b>Actions</b> and select <b>Create new action</b>.</p></li>
                <li><span>2</span><p>Under Authentication, select <b>API key</b>, then choose <b>Bearer</b>.</p></li>
                <li><span>3</span><p>Paste the production value of <code>GPT_ACTION_SECRET</code> into the API key field and save it.</p></li>
                <li><span>4</span><p>Import the OpenAPI schema from this URL, or open it and paste the YAML into the schema editor.</p></li>
              </ol>
              <div className="schema-card">
                <span>OPENAPI 3.1 · YAML</span>
                <code>{schemaUrl}</code>
                <div><CopyButton value={schemaUrl} label="COPY URL" /><a href="/openapi.yaml" target="_blank">VIEW SCHEMA ↗</a></div>
              </div>
              <ol className="detail-list" start={5}>
                <li><span>5</span><p>Confirm the editor detects the expected operations and shows no schema errors.</p></li>
                <li><span>6</span><p>Confirm the schema’s first <code>servers.url</code> matches <code>{props.productionUrl}</code> exactly, with HTTPS and no extra path.</p></li>
                <li><span>7</span><p>For the Privacy Policy URL, paste the project policy URL below.</p></li>
              </ol>
              <div className="schema-card">
                <span>PRIVACY POLICY URL</span>
                <code>{privacyUrl}</code>
                <div><CopyButton value={privacyUrl} label="COPY URL" /><a href="/privacy" target="_blank">VIEW POLICY ↗</a></div>
              </div>
              <div className="schema-card">
                <span>RESPONSIBLE USE URL</span>
                <code>{usageUrl}</code>
                <div><CopyButton value={usageUrl} label="COPY URL" /><a href="/usage" target="_blank">VIEW POLICY ↗</a></div>
              </div>
            </div>
          </section>

          <section id="test" className="guide-section">
            <div className="step-number">08</div>
            <div>
              <p className="section-label">Acceptance check</p>
              <h2>Test in Preview</h2>
              <p>Run these prompts in the builder’s Preview panel. Approve action calls when ChatGPT asks.</p>
              <div className="test-list">
                {props.tests.map((test, index) => (
                  <div key={test.prompt}>
                    <b>{String(index + 1).padStart(2, "0")}</b>
                    <div><span>PROMPT</span><p>{test.prompt}</p><small>Expected: {test.expected}</small></div>
                    <CopyButton value={test.prompt} />
                  </div>
                ))}
              </div>
              <div className="success-card"><span>✓</span><p><b>Ready to publish when</b> diagnostics pass, Actions execute without 401 or domain errors, results contain real sourced data, and the GPT follows the required workflow in its instructions.</p></div>
            </div>
          </section>

          <section id="publish" className="guide-section">
            <div className="step-number">09</div>
            <div>
              <p className="section-label">Access control</p>
              <h2>Publish safely</h2>
              <ol className="detail-list">
                <li><span>1</span><p>Select <b>Create</b> or <b>Update</b> in the GPT editor.</p></li>
                <li><span>2</span><p>For internal Conversion tools, choose <b>Private</b> or the approved <b>Workspace</b> sharing option.</p></li>
                <li><span>3</span><p>Do not publish publicly unless the API, data handling, approved domains, and privacy policy have been reviewed for public access.</p></li>
                <li><span>4</span><p>Share the GPT with a small pilot group first, then re-run the Preview checks after every schema, secret, domain, or instruction change.</p></li>
              </ol>
            </div>
          </section>

          <section id="troubleshooting" className="guide-section">
            <div className="step-number">10</div>
            <div>
              <p className="section-label">Fast diagnosis</p>
              <h2>Troubleshooting</h2>
              <div className="trouble-list">
                <details><summary><code>401 Unauthorized</code><span>＋</span></summary><p>The Action’s Bearer API key does not match this repository’s production <code>GPT_ACTION_SECRET</code>. Update one side, save, and test again. Do not include the word “Bearer” in the secret value itself unless the editor explicitly requests the full header.</p></details>
                <details><summary>Schema will not import<span>＋</span></summary><p>Open <a href="/openapi.yaml">the hosted schema</a> and confirm it loads. Verify valid YAML, unique operation IDs, HTTPS in the first server URL, and no trailing route on the server URL.</p></details>
                <details><summary>Action domain is blocked<span>＋</span></summary><p>Ask the ChatGPT workspace owner to allow the production hostname in GPT Action domain controls. If zero domains are allowed, custom Actions cannot execute.</p></details>
                <details><summary>Action returns HTTP 500 or 503<span>＋</span></summary><p>Run <code>GET /api/diagnostics</code> in the API Explorer. Add the missing server environment variables, redeploy, and repeat the test.</p></details>
                <details><summary>The GPT does not call an Action<span>＋</span></summary><p>Confirm Actions—not Apps—are configured, the operation appears in the editor, and the pasted instructions explicitly require the relevant operation. Re-save, start a new Preview conversation, and ask a concrete test prompt.</p></details>
                <details><summary>Changes do not appear<span>＋</span></summary><p>Deploy the newest repository version, update the schema in the GPT editor, save the GPT, and start a fresh conversation. Existing chats may retain older behavior context.</p></details>
              </div>
            </div>
          </section>
        </article>
      </div>

      <footer>
        <span>CONVERSION CUSTOM GPT SETUP GUIDE</span>
        <span><a href="https://help.openai.com/en/articles/8554397-creating-a-gpt%E2%80%8D" target="_blank" rel="noreferrer">Official GPT creation guide ↗</a></span>
      </footer>
    </main>
  );
}
