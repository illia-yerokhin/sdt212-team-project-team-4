"use client";

import React, { useMemo } from "react";
import { Profile } from "@/lib/cv/schema";
import { redactProfile } from "@/lib/cv/redact";
import { ShieldCheck, Eye, Lock } from "lucide-react";

interface AiViewPanelProps {
  profile: Profile;
}

export function AiViewPanel({ profile }: AiViewPanelProps) {
  const { textSummary, mapping } = useMemo(() => {
    return redactProfile(profile);
  }, [profile]);

  const placeholderCount = Object.keys(mapping).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5 transition-colors">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>What the AI sees</span>
              <span className="px-2 py-0.5 text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 rounded-full border border-amber-200 dark:border-amber-800">
                {placeholderCount} redacted {placeholderCount === 1 ? "value" : "values"}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Privacy-filtered profile preview. Career skills share professional evidence only; use the chat preview to see their exact inputs.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
        <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-500" />
          <span>Browser-Side Redaction Guarantee</span>
        </div>
        <p className="text-[11px] leading-relaxed">
          Fields and sections with the <strong>Private</strong> mark are converted into deterministic placeholders (e.g. <code>&#123;company_1&#125;</code>) in your browser before ever reaching any AI model. Your printed CV still contains all original data.
        </p>
      </div>

      {/* Redacted Text Preview */}
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-blue-500" />
          <span>Redacted Payload Preview:</span>
        </span>
        <pre className="p-4 bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-xs font-mono rounded-xl overflow-x-auto whitespace-pre-wrap border border-slate-200 dark:border-slate-800 leading-relaxed max-h-[450px] overflow-y-auto">
          {textSummary}
        </pre>
      </div>

      {/* Active Mappings Table */}
      {placeholderCount > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Active Placeholder Mapping (In-Memory Only)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {Object.entries(mapping).map(([placeholder, original]) => (
              <div
                key={placeholder}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
              >
                <code className="text-amber-600 dark:text-amber-400 font-mono font-medium">
                  {placeholder}
                </code>
                <span className="text-slate-500 dark:text-slate-400 truncate max-w-[140px]" title={original}>
                  {original}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
