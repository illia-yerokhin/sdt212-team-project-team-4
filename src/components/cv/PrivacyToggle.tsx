"use client";

import React from "react";
import { Lock, Unlock } from "lucide-react";

interface PrivacyToggleProps {
  isPrivate: boolean;
  onToggle: () => void;
  label?: string;
  size?: "sm" | "md";
}

export function PrivacyToggle({ isPrivate, onToggle, label, size = "sm" }: PrivacyToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-lg font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500 select-none ${
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm"
      } ${
        isPrivate
          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-200 dark:hover:bg-amber-900/80"
          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
      }`}
      title={isPrivate ? "Marked private: replaced by placeholder for AI" : "Public: visible to AI features"}
      aria-pressed={isPrivate}
      aria-label={label ? `Toggle privacy for ${label}: currently ${isPrivate ? "Private" : "Public"}` : `Toggle privacy: currently ${isPrivate ? "Private" : "Public"}`}
    >
      {isPrivate ? (
        <>
          <Lock className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Private</span>
        </>
      ) : (
        <>
          <Unlock className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Public</span>
        </>
      )}
    </button>
  );
}
