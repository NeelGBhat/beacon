"use client";

import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { useStored } from "@/components/shared/useStored";
import { isDue, listSchedules } from "@/lib/persistence/store";

/** The due-research check that runs when Horizon opens. Nothing runs in the background. */
export function DueSchedulesNotice() {
  const { value: due } = useStored(() => listSchedules().filter((schedule) => isDue(schedule)), []);
  if (due.length === 0) return null;
  return (
    <aside className="banner" aria-label="Scheduled research due">
      <Icon name="schedule" className="banner-icon" />
      <p>
        {due.length === 1 ? `“${due[0].name}” is due for a fresh run.` : `${due.length} scheduled briefs are due for a fresh run.`}
      </p>
      <Link className="link-button" href="/scheduled">Review schedules</Link>
    </aside>
  );
}
