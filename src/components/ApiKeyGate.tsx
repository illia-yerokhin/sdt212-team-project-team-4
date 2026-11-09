"use client";

import React, { useState } from "react";
import { KeyRound, ExternalLink, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { validateKeyFormat } from "@/lib/provider";
import { ChatError } from "@/lib/types";

interface ApiKeyGateProps {
  onSaveKey: (key: string, remember: boolean) => Promise<{ success: boolean; error?: string }>;
  isTesting: boolean;
  testError: ChatError | null;
}

export function ApiKeyGate({ onSaveKey, isTesting, testError }: ApiKeyGateProps) {
  const [inputKey, setInputKey] = useState("");
  const [remember, setRemember] = useState(false);
  const [formatWarning, setFormatWarning] = useState<string | null>(null);

  const handleKeyChange = (val: string) => {
    setInputKey(val);
    if (!val.trim()) {
      setFormatWarning(null);
      return;
    }
    const check = validateKeyFormat(val);
    setFormatWarning(check.warning || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) return;
    await onSaveKey(inputKey.trim(), remember);
  };

  return (
    <div className="w-full max-w-xl mx-auto my-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4 transition-colors">
      <div className="flex items-center gap-2.5 text-slate-800 dark:text-slate-100">
        <div className="p-2 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
          <KeyRound className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold">Connect your OpenRouter API Key</h2>
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        This assistant runs on your own OpenRouter account (bring-your-own-key). The key is stored only in your browser and used per-request. Free tier models cost \$0.
      </p>

      <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl text-xs text-slate-600 dark:text-slate-300 space-y-1 border border-slate-200/80 dark:border-slate-800">
        <div className="font-medium text-slate-800 dark:text-slate-200">Don&apos;t have an OpenRouter key yet?</div>
        <div>
          1. Sign up or log in at{" "}
          <a
            href="https://openrouter.ai/keys"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-medium"
          >
            openrouter.ai/keys <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <div>2. Create a key and paste it below. You can chat immediately using our included free models!</div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="space-y-1.5">
          <label htmlFor="apiKeyInput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            OpenRouter API Key
          </label>
          <input
            id="apiKeyInput"
            type="password"
            autoComplete="off"
            value={inputKey}
            onChange={(e) => handleKeyChange(e.target.value)}
            placeholder="sk-or-v1-..."
            disabled={isTesting}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
          />
        </div>

        {formatWarning && (
          <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{formatWarning}</span>
          </div>
        )}

        {testError && (
          <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900">
            {testError.message}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            id="rememberKeyCheck"
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-slate-300 dark:border-slate-700 focus:ring-blue-500 bg-white dark:bg-slate-900"
          />
          <label htmlFor="rememberKeyCheck" className="text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
            Remember on this device (stores in localStorage; off by default)
          </label>
        </div>

        <button
          type="submit"
          disabled={isTesting || !inputKey.trim()}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition shadow-sm"
        >
          {isTesting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Testing key with OpenRouter...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Test and Save Key</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
