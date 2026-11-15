"use client";

import React, { useState, useRef, useEffect } from "react";
import { validateMessage, MAX_MESSAGE_CHARS } from "@/lib/limits";
import { Send, Square } from "lucide-react";

interface ComposerProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function Composer({
  onSend,
  onStop,
  isStreaming,
  disabled = false,
  placeholder = "Ask about a vacancy requirement, CV tips, or interview prep...",
}: ComposerProps) {
  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [text]);

  const handleSend = () => {
    if (disabled || isStreaming) return;

    const validation = validateMessage(text);
    if (!validation.valid) {
      if (validation.kind === "too_long") {
        setValidationError(validation.error || `Exceeds max length of ${MAX_MESSAGE_CHARS} characters.`);
      }
      return;
    }

    setValidationError(null);
    const textToSend = text;
    setText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSend(textToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const charCount = text.length;
  const isOverLimit = charCount > MAX_MESSAGE_CHARS;

  return (
    <div className="w-full max-w-4xl 2xl:max-w-5xl mx-auto p-3 sm:p-4 space-y-2">
      {validationError && (
        <div
          role="alert"
          className="text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 px-3 py-2 rounded-xl"
        >
          {validationError}
        </div>
      )}

      <div className="relative flex items-end border border-slate-300 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-colors">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (validationError && e.target.value.length <= MAX_MESSAGE_CHARS) {
              setValidationError(null);
            }
          }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={disabled ? "Please enter an API key to start chatting" : placeholder}
          rows={1}
          className="w-full resize-none py-3 pl-4 pr-14 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none max-h-48 overflow-y-auto"
          aria-label="Chat message input"
        />

        <div className="absolute right-2 bottom-2">
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="p-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl transition"
              title="Stop generation"
              aria-label="Stop generation"
            >
              <Square className="w-4 h-4 fill-white" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={disabled || !text.trim() || isOverLimit}
              className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-xl transition shadow-sm"
              title="Send message (Enter)"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center text-[11px] text-slate-400 dark:text-slate-500 px-1">
        <span>Enter to send, Shift + Enter for new line</span>
        <span className={isOverLimit ? "text-rose-600 font-semibold" : ""}>
          {charCount} / {MAX_MESSAGE_CHARS}
        </span>
      </div>
    </div>
  );
}
