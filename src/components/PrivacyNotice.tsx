"use client";

import React, { useState } from "react";
import { ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";

export function PrivacyNotice() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
      <div className="bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 transition-colors">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Privacy & Data Protection Notice</span>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center gap-1 text-[11px]"
          >
            {isExpanded ? (
              <>
                <span>Less</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Learn more</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        <p className="mt-1 text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
          Conversations are stored only locally in your browser. Our server forwards AI requests and your key to your selected API provider without storing them.
        </p>

        {isExpanded && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div>
              • <strong>DOU vacancies:</strong> Search terms go to DOU through our server. Saved descriptions stay in this browser; relevant passages and their URLs are sent to your chosen AI provider when you chat. Remove them on the DOU vacancies page.
            </div>
            <div>
              • <strong>Career skills:</strong> Starting a skill sends its selected vacancy snapshot and, when enabled, visible professional CV evidence to your AI provider. Contact fields and private CV fields/sections are omitted. Preview the inputs in the skill controls before sending.
            </div>
            <div>
              • <strong>Stateless proxy:</strong> Message text and your API key pass in memory to the selected provider for individual requests and are never written to a database. Choose the destination in Settings before connecting its key.
            </div>
            <div>
              • <strong>Shared computers:</strong> Do not use the app with your key on shared or public computers, as browser storage could be accessible to other users.
            </div>
            <div>
              • <strong>Personal data advisory:</strong> Do not paste sensitive personal details you do not want transmitted to the LLM provider (such as government IDs, passwords, phone numbers, or third-party private data).
            </div>
            <div>
              • <strong>Full control:</strong> You can remove your API key in Settings, and delete all stored conversations, Context materials, quizzes and saved vacancies at any time with "Clear all conversations" at the bottom of the sidebar.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
