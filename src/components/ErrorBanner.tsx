"use client";

import React from "react";
import { ChatError } from "@/lib/types";
import { AlertCircle, RotateCcw, X, Settings } from "lucide-react";

interface ErrorBannerProps {
  error: ChatError | null;
  onRetry: () => void;
  onDismiss: () => void;
  onOpenSettings?: () => void;
}

export function ErrorBanner({ error, onRetry, onDismiss, onOpenSettings }: ErrorBannerProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="w-full max-w-4xl mx-auto mb-3 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl flex items-start justify-between gap-3 text-rose-900 dark:text-rose-200 shadow-sm transition-colors"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <div className="font-semibold">{error.kind.replace(/_/g, " ").toUpperCase()}</div>
          <p className="mt-0.5 text-rose-800 dark:text-rose-300 leading-normal">{error.message}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-800 dark:text-rose-200 bg-rose-100 dark:bg-rose-900/60 hover:bg-rose-200 dark:hover:bg-rose-900 rounded-xl transition"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition shadow-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 text-rose-400 hover:text-rose-700 dark:hover:text-rose-200 rounded transition"
          title="Dismiss error"
          aria-label="Dismiss error"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
