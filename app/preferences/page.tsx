"use client";

import { useState } from "react";
import { useStored } from "@/components/shared/useStored";
import { formatDate } from "@/lib/briefs/text";
import { getPreferences, listFeedback, PREFERENCE_LABELS, resetPreferences, setPreference } from "@/lib/persistence/store";
import { PREFERENCE_KEYS } from "@/lib/research/schemas";

const RATING_LABELS = { helpful: "Helpful", "not-helpful": "Not helpful", more: "More like this", less: "Less detail" } as const;

export default function PreferencesPage() {
  const { value: prefs, ready } = useStored(getPreferences, { enabled: [], signals: {} });
  const { value: feedback } = useStored(listFeedback, []);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="page list-page">
      <header className="page-header">
        <h1 className="title-1">Preferences</h1>
        <p className="lede">
          Your feedback on briefs turns on these preferences, and Horizon adds them as instructions to your next research requests. Nothing is used to retrain a model. Everything stays in this browser.
        </p>
      </header>

      <fieldset className="group pref-list" disabled={!ready}>
        <legend className="sr-only">Research preferences</legend>
        {PREFERENCE_KEYS.map((key) => {
          const on = prefs.enabled.includes(key);
          const count = prefs.signals[key] ?? 0;
          return (
            <label key={key} className="pref">
              <input className="check" type="checkbox" checked={on} onChange={(e) => setPreference(key, e.target.checked)} />
              <span className="pref-text">
              <span className="pref-label">{PREFERENCE_LABELS[key]}</span>
              <span className="pref-source">{count ? `Suggested by ${count} feedback ${count === 1 ? "response" : "responses"}` : on ? "Turned on by you" : ""}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <section className="feedback-log" aria-labelledby="log-h">
        <h2 id="log-h" className="title-3">Recent feedback</h2>
        {feedback.length === 0 ? (
          <p className="muted">No feedback yet. Use “More like this” or “Less detail” under any section of a brief.</p>
        ) : (
          <ul className="group">
            {feedback.slice(0, 12).map((item, index) => (
              <li key={index}>
                <span>{RATING_LABELS[item.rating]}</span> on {item.target === "brief" ? "a whole brief" : `“${item.target.replace(/-/g, " ")}”`} · {formatDate(item.createdAt)}
                {item.note ? <q>{item.note}</q> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="row-actions">
        {confirmReset ? (
          <>
            <span className="confirm-text">Clear all preferences and feedback?</span>
            <button type="button" className="button danger" onClick={() => { resetPreferences(); setConfirmReset(false); }}>Reset</button>
            <button type="button" className="button" onClick={() => setConfirmReset(false)}>Cancel</button>
          </>
        ) : (
          <button type="button" className="button" onClick={() => setConfirmReset(true)}>Reset preferences</button>
        )}
      </div>
    </div>
  );
}
