import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { PREFERENCE_LABELS, recordFeedback, type FeedbackRating } from "@/lib/persistence/store";
import type { Brief } from "@/lib/research/schemas";

function useFeedback(brief: Brief, target: string) {
  const [message, setMessage] = useState("");
  const [chosen, setChosen] = useState<FeedbackRating | null>(null);
  function send(rating: FeedbackRating, note?: string) {
    const learned = recordFeedback({
      briefId: brief.id,
      type: brief.type,
      target,
      rating,
      note: note?.trim() ? note.trim().slice(0, 500) : undefined,
      createdAt: new Date().toISOString(),
    });
    setChosen(rating);
    setMessage(learned ? `Saved. Future briefs will use: ${PREFERENCE_LABELS[learned].toLowerCase()}.` : "Thanks. Your feedback is saved in this browser.");
  }
  return { message, chosen, send };
}

/** Small per-section controls. Each maps to a saved research preference. */
export function SectionFeedback({ brief, target }: { brief: Brief; target: string }) {
  const { message, chosen, send } = useFeedback(brief, target);
  return (
    <div className="section-feedback no-print">
      {message ? (
        <p className="feedback-saved" role="status">
          <Icon name="check" size={15} />
          <span>{message} <Link href="/preferences">Preferences</Link></span>
        </p>
      ) : (
        <>
          <button type="button" className="mini-button" aria-pressed={chosen === "more"} onClick={() => send("more")}>More like this</button>
          <button type="button" className="mini-button" aria-pressed={chosen === "less"} onClick={() => send("less")}>Less detail</button>
        </>
      )}
    </div>
  );
}

export function BriefFeedback({ brief }: { brief: Brief }) {
  const { message, chosen, send } = useFeedback(brief, "brief");
  const [note, setNote] = useState("");
  return (
    <section className="brief-feedback no-print" aria-labelledby="feedback-h">
      <h2 id="feedback-h">Was this brief useful?</h2>
      <div className="row-actions">
        <button type="button" className="button" aria-pressed={chosen === "helpful"} onClick={() => send("helpful", note)}><Icon name="thumbUp" size={17} />Helpful</button>
        <button type="button" className="button" aria-pressed={chosen === "not-helpful"} onClick={() => send("not-helpful", note)}><Icon name="thumbDown" size={17} />Not helpful</button>
      </div>
      <label className="feedback-note">
        <span>What would make it more useful? <span className="field-flag">Optional</span></span>
        <textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <p className="fine-print" role="status">
        {message || "Feedback stays in this browser. It adjusts saved research preferences; it does not retrain any model."}
      </p>
    </section>
  );
}
