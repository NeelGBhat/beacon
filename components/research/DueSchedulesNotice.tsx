"use client";

import Link from "next/link";
import { useStored } from "@/components/shared/useStored";
import { isDue, listSchedules } from "@/lib/persistence/store";

/** The due-research check that runs when Horizon opens. Nothing runs in the background. */
export function DueSchedulesNotice() {
  const { value: due } = useStored(() => listSchedules().filter((schedule) => isDue(schedule)), []);
  if (due.length === 0) return null;
  return (
    <aside className="due-notice" aria-label="Scheduled research due">
      <p>
        {due.length === 1 ? `“${due[0].name}” is due for a fresh run.` : `${due.length} scheduled briefs are due for a fresh run.`}
      </p>
      <Link className="text-button" href="/scheduled">Review schedules</Link>
    </aside>
  );
}
