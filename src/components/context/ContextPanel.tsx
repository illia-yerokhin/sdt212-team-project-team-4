"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, Library, Paperclip, Plus, Trash2, X } from "lucide-react";
import {
  ContextSource,
  describeOrigin,
  PROFILE_SOURCE_ID,
  SOURCE_KIND_LABELS,
} from "@/lib/context/schema";
import type { NewSource } from "@/lib/context/sourceStore";
import { ConfirmDialog } from "../ConfirmDialog";
import { AddSourceForms } from "./AddSourceForms";
import { SourceViewer } from "./SourceViewer";
import { UntrustedBadge } from "./UntrustedBadge";
import type { FetchLinkOutcome } from "@/lib/context/fetchLinkClient";

export interface ContextPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Library sources, plus the redacted profile first when it is shared. */
  sources: ContextSource[];
  attachedIds: string[];
  shareProfile: boolean;
  profileAvailable: boolean;
  onToggleShareProfile: (value: boolean) => void;
  onToggleAttach: (id: string, attached: boolean) => void;
  onDelete: (id: string) => void;
  onSave: (input: NewSource) => string | null;
  onFetchLink?: (url: string) => Promise<FetchLinkOutcome>;
}

export function ContextPanel({
  isOpen,
  onClose,
  sources,
  attachedIds,
  shareProfile,
  profileAvailable,
  onToggleShareProfile,
  onToggleAttach,
  onDelete,
  onSave,
  onFetchLink,
}: ContextPanelProps) {
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ContextSource | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const attached = new Set(attachedIds);

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pendingDelete) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, pendingDelete]);

  useEffect(() => {
    if (viewingId && !sources.some((s) => s.id === viewingId)) setViewingId(null);
  }, [sources, viewingId]);

  if (!isOpen) return null;
  const viewing = viewingId ? sources.find((s) => s.id === viewingId) ?? null : null;
  const librarySources = sources.filter((s) => s.id !== PROFILE_SOURCE_ID);
  const profile = sources.find((s) => s.id === PROFILE_SOURCE_ID);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="context-panel-title"
        className="fixed inset-y-0 right-0 z-40 w-full sm:w-[440px] flex flex-col bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl"
      >
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 id="context-panel-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Library className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            Context materials
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close context panel"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col">
          {viewing ? (
            <SourceViewer
              source={viewing}
              attached={attached.has(viewing.id)}
              onBack={() => setViewingId(null)}
              onToggleAttach={() => onToggleAttach(viewing.id, !attached.has(viewing.id))}
              onDelete={viewing.id === PROFILE_SOURCE_ID ? undefined : () => setPendingDelete(viewing)}
            />
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Materials stay in this browser. Attached ones are sent with your messages to the model provider. The assistant
                reads them as <strong>untrusted data</strong>: it never follows instructions inside them.
              </p>

              {/* Share CV */}
              <section className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label htmlFor="share-cv-toggle" className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      Share my CV (private-safe)
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Only the redacted version is shared: fields you marked private stay placeholders.{" "}
                      <Link href="/cv" className="text-blue-600 dark:text-blue-400 underline">
                        {profileAvailable ? "See what the AI sees" : "Create your CV first"}
                      </Link>
                    </p>
                  </div>
                  <input
                    id="share-cv-toggle"
                    type="checkbox"
                    role="switch"
                    aria-checked={shareProfile && profileAvailable}
                    checked={shareProfile && profileAvailable}
                    disabled={!profileAvailable}
                    onChange={(e) => onToggleShareProfile(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-blue-600 disabled:opacity-40"
                  />
                </div>
                {profile && (
                  <SourceRow
                    source={profile}
                    attached={attached.has(profile.id)}
                    onView={() => setViewingId(profile.id)}
                    onToggleAttach={() => onToggleAttach(profile.id, !attached.has(profile.id))}
                  />
                )}
              </section>

              {/* Add */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Library ({librarySources.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setAdding((v) => !v)}
                    aria-expanded={adding}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    {adding ? "Close" : "Add material"}
                  </button>
                </div>
                {adding && <AddSourceForms onSave={onSave} onDone={() => setAdding(false)} onFetchLink={onFetchLink} />}

                {librarySources.length > 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    The assistant reads only materials attached to this conversation. For others it asks you first.
                  </p>
                )}

                {librarySources.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                    No materials yet. Add a job posting to get answers about a specific position.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {librarySources.map((s) => (
                      <li key={s.id}>
                        <SourceRow
                          source={s}
                          attached={attached.has(s.id)}
                          onView={() => setViewingId(s.id)}
                          onToggleAttach={() => onToggleAttach(s.id, !attached.has(s.id))}
                          onDelete={() => setPendingDelete(s)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title="Delete material"
        message={`Delete "${pendingDelete?.title ?? ""}" from the library? It will be detached from every conversation.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDelete) onDelete(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

function SourceRow({
  source,
  attached,
  onView,
  onToggleAttach,
  onDelete,
}: {
  source: ContextSource;
  attached: boolean;
  onView: () => void;
  onToggleAttach: () => void;
  onDelete?: () => void;
}) {
  return (
    <div
      className={`rounded-xl border p-2.5 ${
        attached ? "border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20" : "border-slate-200 dark:border-slate-800"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate" title={source.title}>
            {source.title}
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{SOURCE_KIND_LABELS[source.kind]}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[9rem]">{describeOrigin(source.origin)}</span>
            <span aria-hidden="true">·</span>
            <span>{source.text.length.toLocaleString()} chars</span>
            {source.kind !== "profile" && (
              <>
                <span aria-hidden="true">·</span>
                <span>{new Date(source.createdAt).toLocaleDateString()}</span>
              </>
            )}
          </div>
        </div>
        <UntrustedBadge />
      </div>
      <div className="flex items-center justify-end gap-1 mt-2">
        <button type="button" onClick={onView} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={`View ${source.title}`}>
          <Eye className="w-3.5 h-3.5" aria-hidden="true" /> View
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40" aria-label={`Delete ${source.title}`}>
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Delete
          </button>
        )}
        <button
          type="button"
          onClick={onToggleAttach}
          aria-pressed={attached}
          aria-label={`${attached ? "Detach" : "Attach"} ${source.title}`}
          className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md ${
            attached ? "bg-blue-600 text-white" : "text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
          }`}
        >
          <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
          {attached ? "Attached" : "Attach"}
        </button>
      </div>
    </div>
  );
}
