import { useEffect, useRef } from "react";
import type { CitationRef } from "@/lib/briefs/text";
import { formatDate } from "@/lib/briefs/text";
import type { Brief } from "@/lib/research/schemas";

type Props = {
  brief: Brief;
  sourceId: string | null;
  citedBy: CitationRef[];
  onNavigate: (id: string) => void;
  onClose: () => void;
};

/** A side sheet showing the evidence behind a citation without leaving the brief. */
export function EvidenceLens({ brief, sourceId, citedBy, onNavigate, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const index = brief.sources.findIndex((s) => s.id === sourceId);
  const source = index >= 0 ? brief.sources[index] : null;

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (source && !node.open) {
      opener.current = document.activeElement as HTMLElement | null;
      node.showModal();
    } else if (!source && node.open) {
      node.close();
    }
  }, [source]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const handleClose = () => {
      onClose();
      opener.current?.focus();
    };
    node.addEventListener("close", handleClose);
    return () => node.removeEventListener("close", handleClose);
  }, [onClose]);

  const prev = index > 0 ? brief.sources[index - 1] : null;
  const next = index >= 0 && index < brief.sources.length - 1 ? brief.sources[index + 1] : null;

  return (
    <dialog
      ref={dialog}
      className="lens"
      aria-labelledby="lens-title"
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
    >
      {source ? (
        <div className="lens-inner">
          <header className="lens-header">
            <p className="eyebrow">Evidence Lens · Source {index + 1} of {brief.sources.length}</p>
            <button type="button" className="lens-close" onClick={() => dialog.current?.close()} aria-label="Close Evidence Lens">
              ×
            </button>
          </header>
          <h2 id="lens-title">{source.title}</h2>
          <dl className="lens-meta">
            <div><dt>Publisher</dt><dd>{source.publisher}</dd></div>
            <div><dt>Published</dt><dd>{source.publishedDate ?? "Not stated"}</dd></div>
            <div><dt>Retrieved</dt><dd>{formatDate(source.retrievedAt)}</dd></div>
          </dl>

          <figure className="lens-excerpt">
            <figcaption>
              {source.excerptKind === "curated"
                ? "Excerpt from the source page, checked by hand for this sample"
                : "Search snippet returned with this result. Horizon did not read the full page."}
            </figcaption>
            {source.excerpt ? <blockquote>{source.excerpt}</blockquote> : <p className="muted">The search service returned no excerpt for this source.</p>}
          </figure>

          <a className="button primary lens-open" href={source.url} target="_blank" rel="noopener noreferrer">
            Open original source <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="lens-url">{source.url}</p>

          <section className="lens-cited" aria-labelledby="lens-cited-h">
            <h3 id="lens-cited-h">Cited in this brief</h3>
            {citedBy.length ? (
              <ul>
                {citedBy.map((ref, i) => (
                  <li key={i}><span>{ref.where}</span>{ref.text}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Retrieved but not cited in the brief.</p>
            )}
          </section>

          <nav className="lens-nav" aria-label="Other sources">
            <button type="button" className="text-button" disabled={!prev} onClick={() => prev && onNavigate(prev.id)}>← Previous source</button>
            <button type="button" className="text-button" disabled={!next} onClick={() => next && onNavigate(next.id)}>Next source →</button>
          </nav>
        </div>
      ) : null}
    </dialog>
  );
}
