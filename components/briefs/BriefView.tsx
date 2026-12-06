"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { EvidenceLens } from "./EvidenceLens";
import { BriefFeedback, SectionFeedback } from "./Feedback";
import { Icon } from "@/components/shared/Icon";
import { figureScale } from "@/lib/briefs/figureScale";
import { briefToText, citationIndex, formatDate } from "@/lib/briefs/text";
import type { Brief, Point } from "@/lib/research/schemas";
import { RESEARCH_CONFIG } from "@/lib/research/types";
import { NOT_VERIFIED } from "@/lib/research/validation";

const LensContext = createContext<{ open: (id: string) => void; number: (id: string) => number }>({
  open: () => {},
  number: () => 0,
});

export function Cites({ ids }: { ids: string[] }) {
  const { open, number } = useContext(LensContext);
  const unique = Array.from(new Set(ids)).filter((id) => number(id) > 0).sort((a, b) => number(a) - number(b));
  if (unique.length === 0) return null;
  return (
    <span className="cites">
      {unique.map((id) => (
        <button key={id} type="button" className="cite" onClick={() => open(id)} aria-label={`Show source ${number(id)}`}>
          {number(id)}
        </button>
      ))}
    </span>
  );
}

/** "google/gemini-3.5-flash" reads as "Gemini 3.5 Flash". */
function modelName(slug: string) {
  const name = slug.split("/").pop() ?? slug;
  return name
    .split("-")
    .map((part) => (/^[a-z]/.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(" ");
}

function KindTag({ kind }: { kind: Point["kind"] }) {
  if (kind === "fact") return null;
  return <span className={`kind ${kind}`}>{kind === "analysis" ? "Analysis" : "Hypothesis"}</span>;
}

function PointText({ point }: { point: Point }) {
  return (
    <>
      <KindTag kind={point.kind} />
      {point.text}
      <Cites ids={point.sourceIds} />
    </>
  );
}

export function BriefView({ brief }: { brief: Brief }) {
  const config = RESEARCH_CONFIG[brief.type];
  const figureBars = useMemo(() => figureScale(brief.figures), [brief.figures]);
  const [lensId, setLensId] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [active, setActive] = useState("summary");
  const sheet = useRef<HTMLDivElement>(null);

  // The paper recedes behind the Evidence Lens around the point the reader is looking at.
  useEffect(() => {
    const node = sheet.current;
    if (!node || !lensId) return;
    const top = node.getBoundingClientRect().top;
    node.style.transformOrigin = `50% ${Math.round(window.innerHeight / 2 - top)}px`;
  }, [lensId]);
  const numbers = useMemo(() => new Map(brief.sources.map((s, i) => [s.id, i + 1])), [brief.sources]);
  const citedBy = useMemo(() => citationIndex(brief), [brief]);
  const lens = useMemo(
    () => ({ open: (id: string) => setLensId(id), number: (id: string) => numbers.get(id) ?? 0 }),
    [numbers],
  );
  const hasComparison = brief.comparison.columns.length > 0 && brief.comparison.rows.length > 0;

  const toc = [
    { id: "summary", label: "Executive overview" },
    { id: "findings", label: "Key findings" },
    ...(brief.figures.length ? [{ id: "figures", label: "Market figures" }] : []),
    ...(hasComparison ? [{ id: "comparison", label: brief.type === "feature" ? "Comparison matrix" : "Alternatives compared" }] : []),
    ...brief.sections.map((s) => ({ id: `section-${s.id}`, label: s.heading })),
    ...(brief.opportunities.length ? [{ id: "opportunities", label: "Potential opportunities" }] : []),
    { id: "takeaways", label: config.takeawaysHeading },
    { id: "limitations", label: "Limitations" },
    { id: "sources", label: "Sources" },
  ];

  // Scroll position drives the table of contents, as in a native document viewer.
  useEffect(() => {
    const targets = toc.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    if (!("IntersectionObserver" in window) || targets.length === 0) return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting ? entry.boundingClientRect.top : Infinity);
        const next = [...visible.entries()].filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1])[0];
        if (next) setActive(next[0]);
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brief.id]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(briefToText(brief));
      setCopied("Brief copied as plain text.");
    } catch {
      setCopied("Copy is not available in this browser. Use Print instead.");
    }
  }, [brief]);

  const scopeEntries = config.fields
    .map((field) => [field.label, brief.scope[field.name]] as const)
    .filter(([, value]) => value);

  const modeLabel = brief.mode === "sample" ? "Sample" : "Live research";

  return (
    <LensContext.Provider value={lens}>
      <article className={lensId ? "brief lens-open" : "brief"} aria-labelledby="brief-title">
        <nav className="brief-toc no-print" aria-label="On this page">
          <p className="toc-title">On this page</p>
          <ol>
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}>{item.label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="sheet" ref={sheet}>
          <header className="brief-header">
            <div className="brief-topline">
              <div className="brief-actions no-print">
                <button type="button" className="tool-button" onClick={copy}><Icon name={copied ? "check" : "copy"} size={17} />Copy</button>
                <button type="button" className="tool-button" onClick={() => window.print()}><Icon name="print" size={17} />Print or save PDF</button>
              </div>
            </div>
            <h1 id="brief-title" className="brief-title">{brief.title}</h1>
            <dl className="brief-meta">
              <div><dt>Research type</dt><dd>{config.label}</dd></div>
              <div>
                <dt>Status</dt>
                <dd className={brief.mode === "sample" ? "mode" : "mode live"}><span className="mode-dot" aria-hidden="true" /><span>{modeLabel}</span></dd>
              </div>
              <div><dt>{brief.mode === "sample" ? "Prepared" : "Generated"}</dt><dd>{formatDate(brief.createdAt)}</dd></div>
              <div><dt>Sources</dt><dd className="tabular">{brief.sources.length}</dd></div>
              {brief.model ? <div><dt>Written by</dt><dd title={brief.model}>{modelName(brief.model)}</dd></div> : null}
              {scopeEntries.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            {brief.mode === "sample" ? (
              <p className="sample-note">
                This is a sample brief, written ahead of time from public sources checked by hand. It shows what Horizon produces; it was not generated just now.{" "}
                <Link className="no-print" href={`/research/${brief.type}`}>Run your own {config.label.toLowerCase()}</Link>
              </p>
            ) : null}
            <p className="sr-only" role="status" aria-live="polite">{copied}</p>
            {copied ? <p className="toast no-print" aria-hidden="true"><Icon name="check" size={16} />{copied}</p> : null}
          </header>

          <div className="brief-body">
            <section id="summary" className="brief-summary" aria-label="Executive overview">
              <p>{brief.summary}</p>
              <SectionFeedback brief={brief} target="summary" />
            </section>

            <section id="findings" className="brief-section" aria-labelledby="findings-h">
              <h2 id="findings-h">Key findings</h2>
              <ol className="findings">
                {brief.keyFindings.map((point, index) => (
                  <li key={index}><PointText point={point} /></li>
                ))}
              </ol>
            </section>

            {brief.figures.length ? (
              <section id="figures" className="brief-section" aria-labelledby="figures-h">
                <h2 id="figures-h">Market figures</h2>
                <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="figures-h">
                  <table className="data-table">
                    <thead>
                      <tr><th scope="col">Estimate</th><th scope="col">Value</th><th scope="col">Scope</th></tr>
                    </thead>
                    <tbody>
                      {brief.figures.map((figure, index) => (
                        <tr key={index}>
                          <th scope="row">{figure.label}</th>
                          <td className="figure-value">
                            {figure.value} <span>{figure.unit}</span>
                            {figureBars[index] !== null ? (
                              <span className="figure-bar" aria-hidden="true">
                                <span style={{ "--w": figureBars[index] } as React.CSSProperties} />
                              </span>
                            ) : null}
                          </td>
                          <td>{figure.scope}<Cites ids={figure.sourceIds} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="fine-print">Figures are reported as each source states them. Estimates from different firms use different definitions and are not directly comparable, so bars only compare a source with itself, and shares are drawn against 100%.</p>
              </section>
            ) : null}

            {hasComparison ? <ComparisonMatrix brief={brief} /> : null}

            {brief.sections.map((section) => (
              <section key={section.id} id={`section-${section.id}`} className="brief-section" aria-labelledby={`h-${section.id}`}>
                <h2 id={`h-${section.id}`}>{section.heading}</h2>
                {section.format === "list" ? (
                  <ul className="points">
                    {section.points.map((point, index) => <li key={index}><PointText point={point} /></li>)}
                  </ul>
                ) : (
                  <div className="prose">
                    {section.points.map((point, index) => <p key={index}><PointText point={point} /></p>)}
                  </div>
                )}
                <SectionFeedback brief={brief} target={section.id} />
              </section>
            ))}

            {brief.opportunities.length ? (
              <section id="opportunities" className="brief-section" aria-labelledby="opp-h">
                <h2 id="opp-h">Potential opportunities</h2>
                <div className="opportunities">
                  {brief.opportunities.map((item, index) => (
                    <article key={index} className="opportunity">
                      <h3>{item.title}</h3>
                      <dl>
                        <div><dt>Who has the problem</dt><dd>{item.who}</dd></div>
                        <div><dt>The problem</dt><dd>{item.problem}</dd></div>
                        <div><dt>Why current solutions may fall short</dt><dd>{item.whyInsufficient}</dd></div>
                        <div><dt>Evidence</dt><dd>{item.evidence}<Cites ids={item.sourceIds} /></dd></div>
                        <div><dt>Still unknown</dt><dd>{item.unknowns}</dd></div>
                        <div><dt>Investigate next</dt><dd>{item.nextStep}</dd></div>
                      </dl>
                    </article>
                  ))}
                </div>
                <p className="fine-print">These are hypotheses drawn from public evidence. None has been validated with customers.</p>
              </section>
            ) : null}

            <section id="takeaways" className="brief-section takeaways-section" aria-labelledby="takeaways-h">
              <h2 id="takeaways-h">{config.takeawaysHeading}</h2>
              <ol className="takeaways">
                {brief.takeaways.map((item, index) => (
                  <li key={index}>
                    <p className={`priority ${item.priority}`}>
                      <span className="priority-meter" aria-hidden="true"><i /><i /><i /></span>
                      {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)} priority
                    </p>
                    <p className="takeaway-action">{item.action}</p>
                    <p className="takeaway-why">{item.rationale}<Cites ids={item.sourceIds} /></p>
                  </li>
                ))}
              </ol>
              <SectionFeedback brief={brief} target="takeaways" />
            </section>

            <section id="limitations" className="brief-section" aria-labelledby="limits-h">
              <h2 id="limits-h">Limitations</h2>
              <ul className="points muted-points">
                {brief.limitations.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
              <p className="fine-print">A citation shows which source supports a statement. It does not mean Horizon has verified the whole source.</p>
            </section>

            <section id="sources" className="brief-section" aria-labelledby="sources-h">
              <h2 id="sources-h">Sources</h2>
              <ol className="source-list">
                {brief.sources.map((source, index) => (
                  <li key={source.id}>
                    <span className="source-number tabular">{index + 1}</span>
                    <div>
                      <button type="button" className="source-title" onClick={() => setLensId(source.id)}>
                        {source.title}
                      </button>
                      <p className="source-meta">
                        {source.publisher}
                        {source.publishedDate ? ` · ${source.publishedDate}` : ""}
                        {" · "}
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          Open source<Icon name="arrowUpRight" size={13} /><span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </p>
                      <p className="print-only source-url">{source.url}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <BriefFeedback brief={brief} />
          </div>
        </div>

        <EvidenceLens
          brief={brief}
          sourceId={lensId}
          citedBy={lensId ? citedBy.get(lensId) ?? [] : []}
          onNavigate={setLensId}
          onClose={() => setLensId(null)}
        />
      </article>
    </LensContext.Provider>
  );
}

function ComparisonMatrix({ brief }: { brief: Brief }) {
  const { columns, rows } = brief.comparison;
  const title = brief.type === "feature" ? "Comparison matrix" : "Alternatives compared";
  return (
    <section id="comparison" className="brief-section matrix-section" aria-labelledby="matrix-h">
      <h2 id="matrix-h">{title}</h2>
      <p className="scroll-hint no-print" aria-hidden="true">Swipe the table to compare every product<Icon name="arrowRight" size={14} /></p>
      <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="matrix-h">
        <table className="matrix">
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Criterion</span></th>
              {columns.map((column) => <th key={column} scope="col">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.criterion}>
                <th scope="row">{row.criterion}</th>
                {row.cells.map((cell, index) => (
                  <td key={index} className={cell.value === NOT_VERIFIED ? "unverified" : undefined}>
                    {cell.value}
                    <Cites ids={cell.sourceIds} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.some((row) => row.cells.some((cell) => cell.value === NOT_VERIFIED)) ? (
        <p className="fine-print">&ldquo;Not verified&rdquo; means the retrieved sources did not support a statement for that cell.</p>
      ) : null}
      <SectionFeedback brief={brief} target="comparison" />
    </section>
  );
}
