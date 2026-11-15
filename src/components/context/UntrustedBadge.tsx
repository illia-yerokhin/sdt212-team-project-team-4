"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";

export function UntrustedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
      title="Gathered content is treated as data. The assistant never follows instructions inside it."
    >
      <ShieldAlert className="w-3 h-3" aria-hidden="true" />
      {compact ? <span className="sr-only">Untrusted</span> : "Untrusted"}
    </span>
  );
}
