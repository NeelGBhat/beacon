import { useEffect, useRef, useState } from "react";
import type { ClientStage } from "@/lib/research/client";

export type StageState = { current: ClientStage; sourceCount?: number; repairing?: boolean };

const ORDER: ClientStage[] = ["scope", "retrieving", "synthesizing", "checking"];

/**
 * Shows only stages the server has actually reported. A step is marked done
 * when the server announces the next one.
 */
export function GenerationStatus({ stages, onCancel }: { stages: StageState; onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const position = stages.current === "repairing" ? ORDER.indexOf("checking") : ORDER.indexOf(stages.current);
  const steps = [
    { label: "Reviewing your research scope" },
    {
      label: "Finding relevant public sources",
      done: stages.sourceCount ? `${stages.sourceCount} sources found` : undefined,
    },
    { label: "Preparing your brief" },
    {
      label: stages.repairing ? "Checking references and correcting the draft" : "Checking references",
    },
  ];

  return (
    <section className="generation" aria-labelledby="generation-title">
      <h2 id="generation-title" ref={heading} tabIndex={-1}>Researching</h2>
      <ol className="generation-steps">
        {steps.map((step, index) => {
          const state = index < position ? "done" : index === position ? "active" : "pending";
          return (
            <li key={step.label} className={`step ${state}`} aria-current={state === "active" ? "step" : undefined}>
              <span className="step-marker" aria-hidden="true" />
              <span className="step-label">{step.label}</span>
              <span className="step-detail">
                {state === "done" ? step.done ?? "Done" : state === "active" ? "In progress" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="visually-hidden" role="status" aria-live="polite">{steps[position]?.label}</p>
      <div className="generation-footer">
        <p className="fine-print">
          <span className="tabular">{seconds}s</span> elapsed. Live research usually takes under two minutes.
        </p>
        <button className="text-button" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
