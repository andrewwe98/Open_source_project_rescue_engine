"use client";

import { FormEvent, useRef, useState } from "react";
import { AnalysisResult, analyzeGithubRepository } from "./data";

const GithubMark = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4a9.6 9.6 0 0 0-3.04 18.7c.48.1.66-.2.66-.46v-1.7c-2.7.59-3.27-1.14-3.27-1.14-.44-1.12-1.08-1.42-1.08-1.42-.88-.6.07-.59.07-.59.98.07 1.49 1 1.49 1 .87 1.5 2.29 1.07 2.85.82.09-.63.34-1.07.62-1.32-2.15-.24-4.41-1.08-4.41-4.8 0-1.06.38-1.93 1-2.61-.1-.24-.43-1.24.1-2.58 0 0 .81-.26 2.64 1a9.2 9.2 0 0 1 4.8 0c1.83-1.26 2.64-1 2.64-1 .53 1.34.2 2.34.1 2.58.62.68 1 1.55 1 2.61 0 3.73-2.27 4.55-4.43 4.79.35.3.66.88.66 1.77v2.63c0 .26.17.57.67.46A9.6 9.6 0 0 0 12 2.4Z" /></svg>;
const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>;
const Spark = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.75 6.25L20 10l-6.25 1.75L12 18l-1.75-6.25L4 10l6.25-1.75L12 2Z" /></svg>;

function relativeDate(value: string) {
  const months = Math.round((Date.now() - new Date(value).getTime()) / 2.628e9);
  if (months < 1) return "this month";
  if (months === 1) return "1 month ago";
  return `${months} months ago`;
}

function Signal({ label, value, note, tone }: { label: string; value: string; note: string; tone: "sun" | "mint" | "lavender" }) {
  return <article className={`signal ${tone}`}>
    <div className="signal-top"><span>{label}</span><span className="dot" /></div>
    <strong>{value}</strong>
    <p>{note}</p>
  </article>;
}

function ResultPanel({ data }: { data: AnalysisResult }) {
  const freshness = relativeDate(data.pushedAt);
  return <section className="result-wrap" aria-live="polite">
    <div className="result-heading">
      <div>
        <p className="eyebrow">Evidence report</p>
        <h2>{data.name}</h2>
        <p className="repo-url"><GithubMark /> {data.fullName} <span>•</span> {data.language}</p>
      </div>
      <a href={data.htmlUrl} target="_blank" rel="noreferrer" className="open-repo">View repository <Arrow /></a>
    </div>

    <div className="evidence-banner">
      <div className="status-orb"><Spark /></div>
      <div><p>What the signals suggest</p><h3>{data.summary}</h3></div>
      <span className="evidence-label">Evidence, not a verdict</span>
    </div>

    <div className="signals-grid">
      <Signal tone="sun" label="Latest activity" value={freshness} note={data.lastCommitMessage || "Latest recorded repository push"} />
      <Signal tone="mint" label="Open conversations" value={`${data.openItems} open items`} note={data.issueNote} />
      <Signal tone="lavender" label="Community signal" value={data.contributors === null ? "Unavailable" : `${data.contributors}${data.contributorsTruncated ? "+" : ""} contributors`} note={data.contributors === null ? "GitHub did not return contributor data for this report." : `${data.stars.toLocaleString()} stars · ${data.forks.toLocaleString()} forks`} />
    </div>

    <div className="detail-grid">
      <article className="detail-card docs-card">
        <div className="card-icon">Aa</div>
        <div><p className="eyebrow">Documentation</p><h3>{data.documentation === "present" ? "README is present" : data.documentation === "missing" ? "README not found" : "Status unavailable"}</h3><p>{data.docsNote}</p></div>
      </article>
      <article className="detail-card">
        <p className="eyebrow">Good first step</p>
        <h3>{data.goodFirstIssues === null ? "Status unavailable" : data.goodFirstIssues ? `${data.goodFirstIssues}${data.goodFirstIssuesTruncated ? "+" : ""} newcomer-friendly issue${data.goodFirstIssues === 1 ? "" : "s"}` : "Browse open items"}</h3>
        <p>{data.goodFirstIssues === null ? "GitHub did not return newcomer issue data for this report." : data.goodFirstIssues ? "A clear place to start a thoughtful contribution." : "Look for a small, well-scoped problem before jumping in."}</p>
      </article>
    </div>

    <p className="disclaimer">This report reads public GitHub signals at a moment in time. Quiet does not mean abandoned, and active does not guarantee maintainer availability.</p>
  </section>;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  async function analyze(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const requestId = ++latestRequest.current;
    setLoading(true); setError("");
    try {
      const analysis = await analyzeGithubRepository(trimmed);
      if (requestId === latestRequest.current) setResult(analysis);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }

  return <main>
    <nav className="nav"><a href="#top" className="brand"><span className="brand-mark"><span /></span>codyza</a><div className="nav-links"><a href="#how-it-works">How it works</a><a href="#signals">Signals</a><a href="https://github.com" target="_blank" rel="noreferrer"><GithubMark /> GitHub</a></div></nav>

    <section className="hero" id="top">
      <div className="hero-copy">
        <p className="eyebrow hero-eyebrow"><span className="tiny-spark">✦</span> Open source, worth a second look</p>
        <h1>Find the <em>quiet</em><br />projects with<br />something to teach.</h1>
        <p className="hero-description">Codyza reads public repository signals to surface projects that may be waiting for a curious contributor. No labels. Just the evidence.</p>
      </div>
      <div className="hero-orbit" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="center-disc"><span>✦</span></div><div className="tag tag-a">thoughtful</div><div className="tag tag-b">open source</div><div className="tag tag-c">potential</div></div>
    </section>

    <section className="search-section" id="signals">
      <div className="search-card">
        <div className="search-prompt"><span className="search-icon"><GithubMark /></span><div><p className="eyebrow">Start exploring</p><h2>Bring a repository into focus</h2></div></div>
        <form onSubmit={analyze} className="search-form">
          <label htmlFor="repo">GitHub repository</label>
          <div className="field-row"><input id="repo" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="owner/repository or GitHub URL" autoComplete="off" /><button type="submit" disabled={loading}>{loading ? "Reading signals…" : <>Analyze <Arrow /></>}</button></div>
          <p className="field-hint">Try <button type="button" onClick={() => setQuery("vercel/next.js")}>vercel/next.js</button> or any public repository.</p>
          {error && <p className="error-message" role="alert">{error}</p>}
        </form>
      </div>
    </section>

    {result && <ResultPanel data={result} />}

    <section className="how-section" id="how-it-works">
      <div><p className="eyebrow">A gentler way to evaluate</p><h2>Signals are context,<br />not a final judgment.</h2></div>
      <div className="steps"><article><span>01</span><h3>Look beyond the date</h3><p>A last commit matters, but a stable library can be exactly where it needs to be.</p></article><article><span>02</span><h3>Read the room</h3><p>Issues, contribution paths, and docs show how a project welcomes attention.</p></article><article><span>03</span><h3>Choose your next move</h3><p>Use the evidence to learn, contribute, or simply carry an idea forward.</p></article></div>
    </section>

    <footer><a href="#top" className="brand"><span className="brand-mark"><span /></span>codyza</a><p>Built for the next person who notices potential.</p><strong>Powered by Codyza.</strong></footer>
  </main>;
}
