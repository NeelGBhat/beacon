"use client";

import Link from "next/link";
import { use } from "react";
import { BriefView } from "@/components/briefs/BriefView";
import { useStored } from "@/components/shared/useStored";
import { getBrief } from "@/lib/persistence/store";

export default function SavedBriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { value: brief, ready } = useStored(() => getBrief(decodeURIComponent(id)), undefined);

  if (!ready) return <div className="page narrow"><p className="muted" role="status">Opening brief…</p></div>;
  if (!brief) {
    return (
      <div className="page narrow empty-state">
        <p className="eyebrow">Brief not found</p>
        <h1>This brief is not saved in this browser.</h1>
        <p>Horizon keeps your library in the browser where the research was run. It may have been deleted, or it was created on another device.</p>
        <div className="row-actions">
          <Link className="button primary" href="/library">Open library</Link>
          <Link className="button" href="/">Start new research</Link>
        </div>
      </div>
    );
  }
  return <BriefView brief={brief} />;
}
