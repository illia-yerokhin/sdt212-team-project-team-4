"use client";

import React, { useEffect, useState } from "react";

/** ". → .. → ..." loop shown while the assistant is still working on a reply. */
export function TypingDots({ intervalMs = 400 }: { intervalMs?: number }) {
  const [count, setCount] = useState(1);

  useEffect(() => {
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      // matchMedia unavailable: keep the animation
    }
    if (reduced) {
      setCount(3);
      return;
    }
    const id = window.setInterval(() => setCount((c) => (c % 3) + 1), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return (
    <span role="status" className="inline-flex items-center text-slate-500 dark:text-slate-400">
      <span className="sr-only">Assistant is responding</span>
      <span aria-hidden="true" className="inline-block w-[1.5em] font-bold text-base leading-none tracking-widest">
        {".".repeat(count)}
      </span>
    </span>
  );
}
