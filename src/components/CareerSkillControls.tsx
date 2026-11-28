"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Sparkles, X } from "lucide-react";
import { listSkills, SKILL_LABELS, type SkillName } from "@/lib/skills/catalog";
import { prepareCareerTask } from "@/lib/skills/clientContext";
import type { CareerSelection } from "@/lib/skills/context";
import { vacancyStore, VACANCIES_CHANGED_EVENT } from "@/lib/jobs/store";
import type { Vacancy } from "@/lib/jobs/schema";

interface Props {
  selection: CareerSelection | null;
  onChange: (selection: CareerSelection | null) => void;
  onStart: () => void;
  isStreaming: boolean;
  canStart: boolean;
}

const SKILL_HINTS: Record<SkillName, string> = {
  "cv-vacancy-match": "Review a saved vacancy's requirements against evidence in your CV.",
  "interview-preparation": "Practise one interview question at a time for a saved vacancy.",
};

const selectClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
const chipClass = "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition";

/**
 * Career skill picker: a compact button next to the message box that opens a popover
 * (a bottom sheet on small screens). When a skill is active the button becomes a chip
 * with the skill and vacancy, and its × returns to General chat.
 */
export function CareerSkillControls({ selection, onChange, onStart, isStreaming, canStart }: Props) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<SkillName | null>(selection?.skillName ?? null);
  const [jobs, setJobs] = useState<Vacancy[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const refresh = () => { setJobs(vacancyStore.list()); setDataVersion((value) => value + 1); };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener(VACANCIES_CHANGED_EVENT, refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); window.removeEventListener(VACANCIES_CHANGED_EVENT, refresh); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); triggerRef.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const preview = useMemo(() => {
    if (!selection) return { task: null, error: "" };
    try { return { task: prepareCareerTask(selection), error: "" }; }
    catch (failure) { return { task: null, error: failure instanceof Error ? failure.message : "The skill inputs could not be prepared." }; }
  // Read saved inputs again after storage/focus events without recalculating on streamed text.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection?.skillName, selection?.vacancyId, selection?.includeCv, selection?.sessionId, dataVersion]);

  const change = (update: Partial<CareerSelection>) => {
    if (selection) onChange({ ...selection, ...update, sessionId: crypto.randomUUID() });
  };

  const chooseSkill = (skillName: SkillName | null) => {
    setPicking(skillName);
    if (!skillName) { onChange(null); setOpen(false); return; }
    if (selection?.skillName === skillName) return;
    onChange({ skillName, vacancyId: selection?.vacancyId ?? "", includeCv: skillName === "cv-vacancy-match", sessionId: crypto.randomUUID() });
  };

  const toggle = () => {
    setPicking(selection?.skillName ?? picking);
    setOpen((value) => !value);
  };

  const vacancy = selection ? jobs.find((job) => job.id === selection.vacancyId) : undefined;
  const activeLabel = selection
    ? `${SKILL_LABELS[selection.skillName]} · ${vacancy ? vacancy.title : "choose a vacancy"}`
    : "Skill: General chat";

  const options: Array<{ value: SkillName | null; title: string; hint: string }> = [
    { value: null, title: "General chat", hint: "Ask anything; attached Context materials and quizzes are available." },
    ...listSkills().map((skill) => ({ value: skill.name, title: SKILL_LABELS[skill.name], hint: SKILL_HINTS[skill.name] ?? skill.description })),
  ];

  return (
    <div ref={rootRef} className="relative inline-flex">
      <div className={`inline-flex items-stretch rounded-lg ${open ? "ring-2 ring-blue-500" : ""}`}>
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={selection ? `Career skill: ${activeLabel}. Change` : "Choose a career skill"}
          className={`${chipClass} max-w-[16rem] sm:max-w-[22rem] ${selection ? "rounded-r-none border-r-0 border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-950" : "border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"}`}
        >
          <Sparkles className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="truncate">{activeLabel}</span>
          {!selection && <ChevronDown className="h-3 w-3 flex-shrink-0" aria-hidden="true" />}
        </button>
        {selection && (
          <button
            type="button"
            onClick={() => chooseSkill(null)}
            disabled={isStreaming}
            aria-label="Back to General chat"
            title="Back to General chat"
            className={`${chipClass} rounded-l-none border-blue-300 bg-blue-50 px-1.5 text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-950`}
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 sm:hidden" aria-hidden="true" onClick={() => setOpen(false)} />
          <section
            role="dialog"
            aria-label="Career skill controls"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-4 text-xs text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:max-h-[70vh] sm:w-[26rem] sm:rounded-2xl"
          >
            <div className="mx-auto -mt-1 mb-3 h-1 w-9 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Career skill</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"><X className="h-4 w-4" /></button>
            </div>

            <div role="radiogroup" aria-label="Career skill" className="mb-3 grid gap-1.5">
              {options.map((option) => {
                const checked = (picking ?? null) === option.value;
                return (
                  <button
                    key={option.value ?? "general"}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    disabled={isStreaming}
                    onClick={() => chooseSkill(option.value)}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition disabled:opacity-60 ${checked ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/50" : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"}`}
                  >
                    <span className={`mt-0.5 h-3.5 w-3.5 flex-shrink-0 rounded-full border-2 ${checked ? "border-blue-600 bg-[radial-gradient(currentColor_40%,transparent_45%)] text-blue-600" : "border-slate-300 dark:border-slate-600"}`} aria-hidden="true" />
                    <span>
                      <span className="block font-semibold">{option.title}</span>
                      <span className="text-[11px] leading-4 text-slate-500 dark:text-slate-400">{option.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {selection && (
              <div className="space-y-2.5">
                <label className="block font-semibold text-slate-600 dark:text-slate-300">Selected vacancy
                  <select aria-label="Selected vacancy" className={selectClass} disabled={isStreaming} value={selection.vacancyId} onChange={(event) => change({ vacancyId: event.target.value })}>
                    <option value="">Choose a saved vacancy…</option>
                    {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}{job.company ? ` — ${job.company}` : ""}</option>)}
                  </select>
                </label>
                {selection.skillName === "interview-preparation" && (
                  <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <input type="checkbox" checked={selection.includeCv} disabled={isStreaming} onChange={(event) => change({ includeCv: event.target.checked })} />
                    Use visible professional CV evidence
                  </label>
                )}
                {preview.error
                  ? <p role="status" className="rounded-lg bg-amber-50 px-2.5 py-2 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">{preview.error}</p>
                  : preview.task && <p className="rounded-lg bg-slate-100 px-2.5 py-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">✓ Vacancy snapshot ready · {preview.task.profile ? `${preview.task.profile.evidence.length} visible CV field${preview.task.profile.evidence.length === 1 ? "" : "s"}` : "CV not shared"}</p>}
                {preview.task && (
                  <details className="text-slate-600 dark:text-slate-300">
                    <summary className="cursor-pointer font-semibold">Preview what will be shared with AI</summary>
                    <div className="mt-2 max-h-48 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                      <div><p className="font-semibold">Selected vacancy snapshot</p><a href={preview.task.vacancy.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{preview.task.vacancy.title}</a><p className="mt-1 whitespace-pre-wrap">{preview.task.vacancy.description}</p></div>
                      <div><p className="font-semibold">Professional CV evidence</p>{preview.task.profile ? preview.task.profile.evidence.map((field) => <p key={field.ref} className="mt-2 whitespace-pre-wrap"><strong>{field.label}:</strong> {field.text}</p>) : <p>No CV evidence is included.</p>}</div>
                    </div>
                  </details>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-700">
                  <div className="flex flex-wrap gap-3">
                    <Link href="/cv" className="text-blue-600 underline dark:text-blue-400">CV builder</Link>
                    <Link href="/jobs" className="text-blue-600 underline dark:text-blue-400">Find vacancies</Link>
                    <button type="button" disabled={isStreaming} onClick={() => change({})} className="text-blue-600 underline disabled:opacity-50 dark:text-blue-400">Restart session</button>
                  </div>
                  <button
                    type="button"
                    onClick={() => { onStart(); setOpen(false); }}
                    disabled={isStreaming || !canStart || !preview.task}
                    className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    {selection.skillName === "cv-vacancy-match" ? "Compare my CV" : "Start mock interview"}
                  </button>
                </div>
                <p className="text-[11px] leading-4 text-slate-500">Changing the skill, vacancy, CV or CV sharing starts a fresh model context; earlier messages stay in this chat. Inputs are sent only when you start or send a message. Context attachments and quizzes are not used in this mode.</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
