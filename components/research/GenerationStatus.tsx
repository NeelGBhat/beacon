import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ClientStage } from "@/lib/research/client";
import { Icon } from "@/components/shared/Icon";

export type StageState = { current: ClientStage; sourceCount?: number; repairing?: boolean };

const ORDER: ClientStage[] = ["scope", "retrieving", "synthesizing", "checking"];

/**
 * The horizon line doubles as the progress bar. Only stages the server has
 * reported are shown; a step is done when the server announces the next one.
 */
export function GenerationStatus({ stages, onCancel }: { stages: StageState; onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const position = stages.current === "repairing" ? ORDER.indexOf("checking") : Math.max(0, ORDER.indexOf(stages.current));
  const steps = [
    { short: "Scope", label: "Reviewing your research scope" },
    {
      short: "Sources",
      label: "Finding relevant public sources",
      done: stages.sourceCount ? `${stages.sourceCount} sources` : undefined,
    },
    { short: "Brief", label: "Preparing your brief" },
    {
      short: "Checks",
      label: stages.repairing ? "Checking references and correcting the draft" : "Checking references",
    },
  ];
  const progress = (position + 0.62) / steps.length;

  return (
    <section className="generation" aria-labelledby="generation-title">
      <h2 id="generation-title" className="visually-hidden" ref={heading} tabIndex={-1}>Researching</h2>
      <p className="generation-now" key={steps[position].label} aria-hidden="true">{steps[position].label}</p>

      <div className="horizon-line is-working" style={{ "--progress": progress } as CSSProperties} aria-hidden="true">
        <span />
      </div>

      <ol className="generation-steps">
        {steps.map((step, index) => {
          const state = index < position ? "done" : index === position ? "active" : "pending";
          return (
            <li key={step.short} className={`step ${state}`} aria-current={state === "active" ? "step" : undefined}>
              <span className="step-marker" aria-hidden="true">{state === "done" ? <Icon name="check" size={12} strokeWidth={2.4} /> : null}</span>
              <span className="step-label">{step.short}<span className="visually-hidden">: {step.label}</span></span>
              <span className="step-detail">
                {state === "done" ? step.done ?? "Done" : state === "active" ? "In progress" : " "}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="visually-hidden" role="status" aria-live="polite">{steps[position]?.label}</p>
      <div className="generation-footer">
        <p className="fine-print">
          <span className="tabular">{seconds}s</span> elapsed. Live research usually takes under 30 seconds.
        </p>
        <button className="button quiet" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
