"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { GenerationStatus, type StageState } from "./GenerationStatus";
import { ScopeForm } from "./ScopeForm";
import { Icon } from "@/components/shared/Icon";
import {
  FREQUENCY_LABELS,
  getPreferences,
  listSchedules,
  markScheduleRun,
  saveBrief,
  saveSchedule,
  type Frequency,
} from "@/lib/persistence/store";
import { requestResearch, ResearchClientError } from "@/lib/research/client";
import { parseResearchInput, type FieldErrors } from "@/lib/research/schemas";
import { RESEARCH_CONFIG, type ResearchType } from "@/lib/research/types";

type Values = Record<string, string>;
type Phase = { kind: "editing" } | { kind: "running"; stages: StageState } | { kind: "error"; error: ResearchClientError };

const draftKey = (type: ResearchType) => `horizon:draft:${type}`;
const ACCESS_KEY = "horizon:access";

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    /* optional */
  }
}

export function ResearchWorkspace({ type }: { type: ResearchType }) {
  const config = RESEARCH_CONFIG[type];
  const router = useRouter();
  const params = useSearchParams();
  const scheduleId = params.get("schedule");
  const autoRun = params.get("run") === "1";

  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<Phase>({ kind: "editing" });
  const [accessCode, setAccessCode] = useState("");
  const [notice, setNotice] = useState("");
  const controller = useRef<AbortController | null>(null);
  const started = useRef(false);
  const autoRunDone = useRef(false);

  // Restore the draft for this research type, or the saved schedule definition.
  useEffect(() => {
    setAccessCode(readSession(ACCESS_KEY) ?? "");
    if (scheduleId) {
      const schedule = listSchedules().find((item) => item.id === scheduleId && item.type === type);
      if (schedule) {
        setValues(schedule.input);
        setNotice(`Scheduled research: ${schedule.name}`);
        return;
      }
    }
    const draft = readSession(draftKey(type));
    if (draft) {
      try {
        setValues(JSON.parse(draft) as Values);
      } catch {
        /* ignore malformed draft */
      }
    }
  }, [type, scheduleId]);

  const updateValues = useCallback(
    (next: Values) => {
      setValues(next);
      writeSession(draftKey(type), JSON.stringify(next));
    },
    [type],
  );

  const run = useCallback(
    async (current: Values) => {
      if (started.current) return; // duplicate submission guard
      const parsed = parseResearchInput(type, current);
      if (!parsed.ok) {
        setErrors(parsed.errors);
        const first = Object.keys(parsed.errors)[0];
        document.getElementById(`field-${first}`)?.focus();
        return;
      }
      setErrors({});
      started.current = true;
      const abort = new AbortController();
      controller.current = abort;
      setPhase({ kind: "running", stages: { current: "scope" } });

      try {
        const { brief } = await requestResearch(
          { type, input: current, preferences: getPreferences().enabled },
          {
            signal: abort.signal,
            accessCode: accessCode || undefined,
            onStage: (stage, detail) =>
              setPhase((prev) =>
                prev.kind === "running"
                  ? {
                      kind: "running",
                      stages: {
                        ...prev.stages,
                        current: stage,
                        sourceCount: typeof detail?.sourceCount === "number" ? detail.sourceCount : prev.stages.sourceCount,
                        repairing: prev.stages.repairing || stage === "repairing",
                      },
                    }
                  : prev,
              ),
          },
        );
        saveBrief(brief);
        if (scheduleId) markScheduleRun(scheduleId);
        router.push(`/brief/${encodeURIComponent(brief.id)}`);
      } catch (error) {
        const e = error instanceof ResearchClientError ? error : new ResearchClientError("unknown", "Something went wrong. Try again.");
        if (e.fieldErrors) setErrors(e.fieldErrors);
        setPhase(e.code === "cancelled" ? { kind: "editing" } : { kind: "error", error: e });
        started.current = false;
      } finally {
        controller.current = null;
      }
    },
    [type, accessCode, scheduleId, router],
  );

  // "Run now" from the schedule page starts the saved definition once.
  useEffect(() => {
    if (autoRun && scheduleId && !autoRunDone.current && Object.keys(values).length > 0) {
      autoRunDone.current = true;
      void run(values);
    }
  }, [autoRun, scheduleId, values, run]);

  useEffect(() => () => controller.current?.abort(), []);

  function schedule(frequency: Frequency): string | null {
    const parsed = parseResearchInput(type, values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      return null;
    }
    const required = config.fields.find((field) => field.required);
    const name = `${config.label}: ${values[required?.name ?? ""] ?? ""}`.trim();
    saveSchedule({
      id: `schedule-${crypto.randomUUID()}`,
      type,
      name,
      input: Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim())),
      frequency,
      createdAt: new Date().toISOString(),
    });
    return `Saved. ${FREQUENCY_LABELS[frequency]}, starting from today.`;
  }

  const running = phase.kind === "running";

  return (
    <div className={running ? "page workspace is-running" : "page workspace"}>
      <Link className="back-link" href="/"><Icon name="chevronLeft" size={16} />All research types</Link>
      <header className="workspace-header">
        <h1 className="title-1">{config.label}</h1>
        <p className="lede">{config.formIntro}</p>
        {notice ? <p className="notice" role="status">{notice}</p> : null}
      </header>

      {running ? (
        <GenerationStatus stages={phase.stages} onCancel={() => controller.current?.abort()} />
      ) : (
        <>
          {phase.kind === "error" ? (
            <div className="error-panel" role="alert">
              <Icon name="alert" size={22} className="error-icon" />
              <div className="error-body">
              <p className="error-title">The brief could not be completed.</p>
              <p>{phase.error.message}</p>
              {phase.error.code === "access_code" ? (
                <label className="access-field">
                  <span>Demo access code</span>
                  <input
                    type="password"
                    autoComplete="off"
                    value={accessCode}
                    onChange={(event) => {
                      setAccessCode(event.target.value);
                      writeSession(ACCESS_KEY, event.target.value);
                    }}
                  />
                </label>
              ) : null}
              <div className="row-actions">
                {phase.error.retryable || phase.error.code === "access_code" ? (
                  <button className="button primary" type="button" onClick={() => void run(values)}>Try again</button>
                ) : null}
                <Link className="button" href={`/sample/${type}`}>Read the sample brief</Link>
              </div>
              </div>
            </div>
          ) : null}
          <ScopeForm
            type={type}
            values={values}
            errors={errors}
            onChange={updateValues}
            onSubmit={() => void run(values)}
            onSchedule={schedule}
          />
        </>
      )}
    </div>
  );
}
