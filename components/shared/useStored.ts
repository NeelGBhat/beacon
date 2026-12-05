"use client";

import { useEffect, useRef, useState } from "react";
import { subscribe } from "@/lib/persistence/store";

/** Reads browser-local data after mount and re-reads whenever Horizon storage changes. */
export function useStored<T>(read: () => T, fallback: T): { value: T; ready: boolean } {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  const reader = useRef(read);
  reader.current = read;

  useEffect(() => {
    const update = () => setValue(reader.current());
    update();
    setReady(true);
    return subscribe(update);
  }, []);

  return { value, ready };
}
