import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { FREQUENCY_LABELS, type Frequency } from "@/lib/persistence/store";
import type { FieldErrors } from "@/lib/research/schemas";
import { EMPHASIS_OPTIONS, RESEARCH_CONFIG, type FieldConfig, type ResearchType } from "@/lib/research/types";

type Props = {
  type: ResearchType;
  values: Record<string, string>;
  errors: FieldErrors;
  onChange: (values: Record<string, string>) => void;
  onSubmit: () => void;
  onSchedule: (frequency: Frequency) => string | null;
};

export function ScopeForm({ type, values, errors, onChange, onSubmit, onSchedule }: Props) {
  const config = RESEARCH_CONFIG[type];
  const textFields = config.fields.filter((field) => field.name !== "emphasis");
  const primary = textFields.filter((field) => field.required);
  // The first optional field stays visible; the rest sit behind "Refine scope".
  const optional = textFields.filter((field) => !field.required);
  const visibleOptional = optional.slice(0, 1);
  const hiddenOptional = optional.slice(1);
  const hasEmphasis = config.fields.some((field) => field.name === "emphasis");
  const refined = [...hiddenOptional.map((f) => f.name), "emphasis"].some((name) => values[name]);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>("weekly");
  const [scheduleMessage, setScheduleMessage] = useState("");

  const set = (name: string, value: string) => onChange({ ...values, [name]: value });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="scope-form" onSubmit={submit} noValidate>
      <div className="examples">
        <span className="examples-label" id="examples-label">Try an example</span>
        <div className="examples-list" role="group" aria-labelledby="examples-label">
          {config.examples.map((example) => {
            const label = example[primary[0].name];
            return (
              <button key={label} type="button" className="chip" onClick={() => onChange({ ...example })}>
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {[...primary, ...visibleOptional].map((field) => (
        <Field key={field.name} field={field} value={values[field.name] ?? ""} error={errors[field.name]} onChange={set} />
      ))}

      {hiddenOptional.length || hasEmphasis ? (
        <details className="refine" open={refined || undefined}>
          <summary>Refine scope</summary>
          <div className="refine-body">
            {hiddenOptional.map((field) => (
              <Field key={field.name} field={field} value={values[field.name] ?? ""} error={errors[field.name]} onChange={set} />
            ))}
            {hasEmphasis ? (
              <fieldset className="emphasis">
                <legend>Research emphasis</legend>
                <div className="chip-row">
                  {EMPHASIS_OPTIONS.map((option) => {
                    const checked = (values.emphasis || "Balanced") === option;
                    return (
                      <label key={option} className={checked ? "chip selected" : "chip"}>
                        <input
                          type="radio"
                          name="emphasis"
                          value={option}
                          checked={checked}
                          onChange={() => set("emphasis", option === "Balanced" ? "" : option)}
                        />
                        {option}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
          </div>
        </details>
      ) : null}

      {errors.form ? <p className="field-error" role="alert">{errors.form}</p> : null}

      <div className="form-actions">
        <button className="button primary large" type="submit">
          Generate brief <span aria-hidden="true">↗</span>
        </button>
        <button
          className="text-button"
          type="button"
          aria-expanded={scheduleOpen}
          aria-controls="schedule-panel"
          onClick={() => {
            setScheduleOpen((open) => !open);
            setScheduleMessage("");
          }}
        >
          Schedule instead
        </button>
        <Link className="text-button" href={`/sample/${type}`}>Read a sample</Link>
      </div>

      {scheduleOpen ? (
        <div className="schedule-panel" id="schedule-panel">
          <label>
            <span>Repeat this research</span>
            <select value={frequency} onChange={(event) => setFrequency(event.target.value as Frequency)}>
              {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((key) => (
                <option key={key} value={key}>{FREQUENCY_LABELS[key]}</option>
              ))}
            </select>
          </label>
          <button className="button" type="button" onClick={() => setScheduleMessage(onSchedule(frequency) ?? "")}>
            Save schedule
          </button>
          <p className="fine-print" role="status">
            {scheduleMessage ? (
              <>{scheduleMessage} <Link href="/scheduled">View schedules</Link></>
            ) : (
              "Schedules are saved in this browser. Horizon reminds you when one is due; it does not run while the app is closed."
            )}
          </p>
        </div>
      ) : null}
    </form>
  );
}

function Field({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldConfig;
  value: string;
  error?: string;
  onChange: (name: string, value: string) => void;
}) {
  const id = `field-${field.name}`;
  const hintId = useId();
  const errorId = `${id}-error`;
  const describedBy = [field.hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={field.required ? "field required" : "field"}>
      <label htmlFor={id}>
        {field.label}
        <span className="field-flag">{field.required ? "Required" : "Optional"}</span>
      </label>
      <input
        id={id}
        name={field.name}
        type="text"
        value={value}
        maxLength={field.list ? 300 : 160}
        autoComplete="off"
        placeholder={`e.g. ${field.placeholder}`}
        required={field.required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(field.name, event.target.value)}
      />
      {field.hint ? <p className="field-hint" id={hintId}>{field.hint}</p> : null}
      {error ? <p className="field-error" id={errorId}>{error}</p> : null}
    </div>
  );
}
