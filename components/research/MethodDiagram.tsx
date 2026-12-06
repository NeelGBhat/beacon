"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/shared/Icon";

type Props = {
  /** Real scope and sources from the industry sample, so the diagram shows the product's own material. */
  scope: { label: string; value: string }[];
  sources: string[];
  totalSources: number;
};

/**
 * How a live brief is made, drawn as the path the evidence takes.
 * The rail fills and each stage lights in turn the first time the diagram scrolls into view.
 * Without JavaScript, or with reduced motion, it renders complete and still.
 */
export function MethodDiagram({ scope, sources, totalSources }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.85) return; // already on screen: show it as is, no replay
    node.dataset.armed = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.dataset.in = "";
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="diagram" ref={ref}>
      <ol className="diagram-stages">
        <li className="stage" style={{ "--i": 0 } as React.CSSProperties}>
          <span className="stage-node" aria-hidden="true" />
          <h3>Scope</h3>
          <p>You name the subject. Every field is checked before anything runs.</p>
          <div className="artifact artifact-scope" aria-hidden="true">
            {scope.map((field) => (
              <span key={field.label} className="mini-field">
                <span>{field.label}</span>
                {field.value}
              </span>
            ))}
          </div>
        </li>

        <li className="stage" style={{ "--i": 1 } as React.CSSProperties}>
          <span className="stage-node" aria-hidden="true" />
          <h3>Search</h3>
          <p>Two web searches. Only pages the search returns become numbered sources.</p>
          <ol className="artifact artifact-sources" aria-hidden="true">
            {sources.map((publisher, i) => (
              <li key={publisher}>
                <span className="cite">{i + 1}</span>
                {publisher}
              </li>
            ))}
            <li className="more">and {totalSources - sources.length} more</li>
          </ol>
        </li>

        <li className="stage" style={{ "--i": 2 } as React.CSSProperties}>
          <span className="stage-node" aria-hidden="true" />
          <h3>Write</h3>
          <p>One model call drafts the brief as structured data, reading only those sources.</p>
          <ul className="artifact artifact-sections" aria-hidden="true">
            <li>Executive overview</li>
            <li>Key findings</li>
            <li>Comparison matrix</li>
            <li>Takeaways</li>
            <li>Limitations</li>
          </ul>
        </li>

        <li className="stage" style={{ "--i": 3 } as React.CSSProperties}>
          <span className="stage-node" aria-hidden="true" />
          <h3>Check</h3>
          <p>Citations, numbers and sections are verified. One repair attempt, otherwise nothing is shown.</p>
          <ul className="artifact artifact-checks" aria-hidden="true">
            <li><Icon name="check" size={14} />Cites a retrieved source</li>
            <li><Icon name="check" size={14} />Numbers match the excerpt</li>
            <li><span className="not-verified">Not verified</span>when unsupported</li>
          </ul>
        </li>

        <li className="stage stage-final" style={{ "--i": 4 } as React.CSSProperties}>
          <span className="stage-node" aria-hidden="true" />
          <h3>Brief</h3>
          <p>Every claim opens its evidence in one click, in the Evidence Lens.</p>
          <div className="artifact artifact-lens" aria-hidden="true">
            <span className="lens-mini-top">Source 3 of {totalSources}</span>
            <span className="lens-mini-title">{sources[2]}</span>
            <span className="lens-mini-link">Open original source<Icon name="arrowUpRight" size={13} /></span>
          </div>
        </li>
      </ol>
    </div>
  );
}
