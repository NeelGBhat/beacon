import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/shared/Icon";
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

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 0.5; // px per ms, a deliberate flick

/** A sheet showing the evidence behind a citation without leaving the brief. */
export function EvidenceLens({ brief, sourceId, citedBy, onNavigate, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const drag = useRef<{ id: number; startY: number; lastY: number; lastT: number; velocity: number } | null>(null);
  const index = brief.sources.findIndex((s) => s.id === sourceId);
  const source = index >= 0 ? brief.sources[index] : null;

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (source && !node.open) {
      opener.current = document.activeElement as HTMLElement | null;
      node.style.transform = "";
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

  // Bottom sheet on phones: the grabber tracks the finger 1:1 and a flick or a long pull dismisses.
  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, startY: event.clientY, lastY: event.clientY, lastT: event.timeStamp, velocity: 0 };
    dialog.current?.classList.add("dragging");
  }
  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const node = dialog.current;
    if (!state || !node || event.pointerId !== state.id) return;
    const dy = event.clientY - state.startY;
    const dt = Math.max(1, event.timeStamp - state.lastT);
    state.velocity = (event.clientY - state.lastY) / dt;
    state.lastY = event.clientY;
    state.lastT = event.timeStamp;
    // Rubber-band upward: resistance grows the further it is pulled past the resting point.
    const offset = dy >= 0 ? dy : -((-dy * 60) / (60 + -dy));
    node.style.transform = `translateY(${offset}px)`;
  }
  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const node = dialog.current;
    if (!state || !node || event.pointerId !== state.id) return;
    drag.current = null;
    node.classList.remove("dragging");
    const dy = event.clientY - state.startY;
    if (dy > DISMISS_DISTANCE || state.velocity > DISMISS_VELOCITY) {
      node.style.transform = "translateY(100%)";
      window.setTimeout(() => node.close(), 220);
    } else {
      node.style.transform = "";
    }
  }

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
          <div
            className="lens-grabber"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <span aria-hidden="true" />
          </div>
          <header className="lens-header">
            <p className="lens-position">
              Evidence Lens <span aria-hidden="true">·</span> <span className="tabular">Source {index + 1} of {brief.sources.length}</span>
            </p>
            <div className="lens-controls">
              <button type="button" className="icon-button" disabled={!prev} onClick={() => prev && onNavigate(prev.id)} aria-label="Previous source">
                <Icon name="chevronLeft" />
              </button>
              <button type="button" className="icon-button" disabled={!next} onClick={() => next && onNavigate(next.id)} aria-label="Next source">
                <Icon name="chevronRight" />
              </button>
              <button type="button" className="icon-button" onClick={() => dialog.current?.close()} aria-label="Close Evidence Lens">
                <Icon name="close" />
              </button>
            </div>
          </header>

          <div className="lens-content" key={source.id}>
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
              Open original source <Icon name="arrowUpRight" size={17} />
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
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
