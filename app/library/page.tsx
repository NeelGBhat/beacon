"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useStored } from "@/components/shared/useStored";
import { formatDate } from "@/lib/briefs/text";
import { deleteBrief, listBriefs } from "@/lib/persistence/store";
import { RESEARCH_CONFIG, RESEARCH_LIST, type ResearchType } from "@/lib/research/types";

export default function LibraryPage() {
  const { value: briefs, ready } = useStored(listBriefs, []);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ResearchType | "all">("all");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return briefs.filter(
      (brief) =>
        (type === "all" || brief.type === type) &&
        (!q || `${brief.title} ${brief.summary} ${Object.values(brief.scope).join(" ")}`.toLowerCase().includes(q)),
    );
  }, [briefs, query, type]);

  return (
    <div className="page list-page">
      <header className="page-header">
        <h1 className="title-1">Library</h1>
        <p className="lede">Live briefs are saved automatically in this browser. They are not stored on a server and will not appear on other devices.</p>
      </header>

      {ready && briefs.length > 0 ? (
        <div className="filters" role="search">
          <label className="search-field">
            <span className="sr-only">Search saved briefs</span>
            <Icon name="search" size={17} />
            <input type="search" placeholder="Search by title or topic" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="select">
            <span className="sr-only">Filter by research type</span>
            <select value={type} onChange={(e) => setType(e.target.value as ResearchType | "all")}>
              <option value="all">All research types</option>
              {RESEARCH_LIST.map((item) => <option key={item.type} value={item.type}>{item.label}</option>)}
            </select>
            <Icon name="chevronDown" size={16} />
          </label>
        </div>
      ) : null}

      <p className="sr-only" role="status">{status}</p>

      {!ready ? (
        <p className="muted" role="status">Loading your library…</p>
      ) : briefs.length === 0 ? (
        <div className="empty-state group">
          <Icon name="library" size={28} className="empty-icon" />
          <h2>No saved briefs yet</h2>
          <p>Run a live brief and it will appear here. You can also read the six sample briefs from the research screen.</p>
          <Link className="button primary" href="/">Start research</Link>
        </div>
      ) : visible.length === 0 ? (
        <p className="muted empty-inline">No briefs match that search.</p>
      ) : (
        <ul className="group record-list">
          {visible.map((brief) => (
            <li key={brief.id} className="record">
              <div className="record-main">
                <h2><Link href={`/brief/${encodeURIComponent(brief.id)}`}>{brief.title}</Link></h2>
                <p className="record-meta">{RESEARCH_CONFIG[brief.type].label} · {formatDate(brief.createdAt)} · <span className="tabular">{brief.sources.length}</span> sources</p>
                <p className="record-summary">{brief.summary}</p>
              </div>
              <div className="record-actions">
                {confirming === brief.id ? (
                  <>
                    <span className="confirm-text">Delete this brief?</span>
                    <button type="button" className="mini-button danger" onClick={() => { deleteBrief(brief.id); setConfirming(null); setStatus("Brief deleted."); }}>Delete</button>
                    <button type="button" className="mini-button" onClick={() => setConfirming(null)}>Keep</button>
                  </>
                ) : (
                  <button type="button" className="mini-button" onClick={() => setConfirming(brief.id)}>
                    Delete<span className="sr-only"> {brief.title}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
