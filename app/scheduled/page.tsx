"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { useStored } from "@/components/shared/useStored";
import { formatDate } from "@/lib/briefs/text";
import {
  deleteSchedule,
  FREQUENCY_LABELS,
  isDue,
  listSchedules,
  nextDueDate,
  saveSchedule,
  type Frequency,
} from "@/lib/persistence/store";
import { RESEARCH_CONFIG, RESEARCH_LIST } from "@/lib/research/types";

export default function ScheduledPage() {
  const { value: schedules, ready } = useStored(listSchedules, []);
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <div className="page list-page">
      <header className="page-header">
        <h1 className="title-1">Scheduled</h1>
        <p className="lede">
          Save a research definition and how often you want it refreshed. This prototype keeps schedules in your browser and flags them when they are due. It does not run research while Horizon is closed.
        </p>
      </header>

      {!ready ? (
        <p className="muted" role="status">Loading schedules…</p>
      ) : schedules.length === 0 ? (
        <div className="empty-state group">
          <Icon name="schedule" size={28} className="empty-icon" />
          <h2>No schedules yet</h2>
          <p>Open any research type, fill in the scope and choose <strong>Schedule instead</strong>.</p>
          <ul className="inline-links">
            {RESEARCH_LIST.map((item) => <li key={item.type}><Link href={`/research/${item.type}`}>{item.label}</Link></li>)}
          </ul>
        </div>
      ) : (
        <ul className="group record-list">
          {schedules.map((schedule) => {
            const due = isDue(schedule);
            return (
              <li key={schedule.id} className="record">
                <div className="record-main">
                  <h2>{schedule.name}</h2>
                  <p className="record-meta">{RESEARCH_CONFIG[schedule.type].label}</p>
                  <p className="record-summary">
                    {due ? <strong className="due"><span className="due-dot" aria-hidden="true" />Due now. </strong> : null}
                    Next due {formatDate(nextDueDate(schedule).toISOString())}.{" "}
                    {schedule.lastRunAt ? `Last run ${formatDate(schedule.lastRunAt)}.` : "Not run yet."}
                  </p>
                  <label className="inline-select">
                    <span>Frequency</span>
                    <span className="select small">
                      <select
                        value={schedule.frequency}
                        onChange={(e) => saveSchedule({ ...schedule, frequency: e.target.value as Frequency })}
                      >
                        {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((key) => <option key={key} value={key}>{FREQUENCY_LABELS[key]}</option>)}
                      </select>
                      <Icon name="chevronDown" size={15} />
                    </span>
                  </label>
                </div>
                <div className="record-actions">
                  <Link className="button primary small" href={`/research/${schedule.type}?schedule=${encodeURIComponent(schedule.id)}&run=1`}>Run now</Link>
                  <Link className="mini-button" href={`/research/${schedule.type}?schedule=${encodeURIComponent(schedule.id)}`}>Edit scope</Link>
                  {confirming === schedule.id ? (
                    <>
                      <button type="button" className="mini-button danger" onClick={() => { deleteSchedule(schedule.id); setConfirming(null); }}>Remove</button>
                      <button type="button" className="mini-button" onClick={() => setConfirming(null)}>Keep</button>
                    </>
                  ) : (
                    <button type="button" className="mini-button" onClick={() => setConfirming(schedule.id)}>Remove<span className="sr-only"> {schedule.name}</span></button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
