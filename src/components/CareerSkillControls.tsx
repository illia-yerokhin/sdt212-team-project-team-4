"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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

const selectClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

export function CareerSkillControls({ selection, onChange, onStart, isStreaming, canStart }: Props) {
  const [jobs, setJobs] = useState<Vacancy[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  useEffect(() => {
    const refresh = () => { setJobs(vacancyStore.list()); setDataVersion((value) => value + 1); };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener(VACANCIES_CHANGED_EVENT, refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); window.removeEventListener(VACANCIES_CHANGED_EVENT, refresh); };
  }, []);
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

  return <section aria-label="Career skill controls" className="mx-auto w-full max-w-4xl space-y-3 px-4 py-3 text-xs">
    <div className="flex flex-wrap gap-3">
      <label className="min-w-48 flex-1 font-medium text-slate-700 dark:text-slate-300">Career skill
        <select aria-label="Career skill" className={selectClass} disabled={isStreaming} value={selection?.skillName ?? ""} onChange={(event) => {
          const skillName = event.target.value as SkillName;
          onChange(skillName ? { skillName, vacancyId: selection?.vacancyId ?? "", includeCv: skillName === "cv-vacancy-match", sessionId: crypto.randomUUID() } : null);
        }}>
          <option value="">General chat</option>
          {listSkills().map((skill) => <option key={skill.name} value={skill.name}>{SKILL_LABELS[skill.name]}</option>)}
        </select>
      </label>
      {selection && <label className="min-w-48 flex-[2] font-medium text-slate-700 dark:text-slate-300">Selected vacancy
        <select aria-label="Selected vacancy" className={selectClass} disabled={isStreaming} value={selection.vacancyId} onChange={(event) => change({ vacancyId: event.target.value })}>
          <option value="">Choose a saved vacancy…</option>
          {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}{job.company ? ` — ${job.company}` : ""}</option>)}
        </select>
      </label>}
    </div>
    {selection && <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/50">
      <p className="leading-5 text-slate-600 dark:text-slate-300">{selection.skillName === "cv-vacancy-match" ? "Review vacancy requirements against evidence in your saved CV. Private fields and sections are excluded; contact fields are never included in the skill's CV context." : "Practice one interview question at a time using the selected vacancy. Add CV evidence below if you want personalized practice."}</p>
      {selection.skillName === "interview-preparation" && <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300"><input type="checkbox" checked={selection.includeCv} disabled={isStreaming} onChange={(event) => change({ includeCv: event.target.checked })} />Use visible professional CV evidence</label>}
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/cv" className="text-blue-600 underline dark:text-blue-400">Open CV builder</Link>
        <Link href="/jobs" className="text-blue-600 underline dark:text-blue-400">Find vacancies</Link>
        <button type="button" disabled={isStreaming} onClick={() => change({})} className="text-blue-600 underline disabled:opacity-50 dark:text-blue-400">Restart skill session</button>
      </div>
      {preview.error ? <p role="status" className="text-amber-800 dark:text-amber-300">{preview.error}</p> : preview.task && <p className="text-slate-500">Vacancy snapshot ready · {preview.task.profile ? `${preview.task.profile.evidence.length} visible CV field${preview.task.profile.evidence.length === 1 ? "" : "s"}` : "CV not shared"}</p>}
      {preview.task && <details className="text-slate-600 dark:text-slate-300"><summary className="cursor-pointer font-medium">Preview what will be shared with AI</summary>
        <div className="mt-2 max-h-64 space-y-3 overflow-y-auto rounded-lg bg-white p-3 dark:bg-slate-950">
          <div><p className="font-semibold">Selected vacancy snapshot</p><a href={preview.task.vacancy.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{preview.task.vacancy.title}</a><p className="mt-1 whitespace-pre-wrap">{preview.task.vacancy.description}</p></div>
          <div><p className="font-semibold">Professional CV evidence</p>{preview.task.profile ? preview.task.profile.evidence.map((field) => <p key={field.ref} className="mt-2 whitespace-pre-wrap"><strong>{field.label}:</strong> {field.text}</p>) : <p>No CV evidence is included.</p>}</div>
        </div>
      </details>}
      <p className="text-[11px] text-slate-500">Changing the skill, vacancy, CV or CV sharing starts a fresh model context. Earlier messages remain in this chat. Inputs are sent only when you start or send a message.</p>
      <p className="text-[11px] text-slate-500">General-chat Context attachments and quiz tools are not used in this mode. Return to General chat to use them.</p>
      <button type="button" onClick={onStart} disabled={isStreaming || !canStart || !preview.task} className="rounded-lg bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-40">{selection.skillName === "cv-vacancy-match" ? "Compare my CV" : "Start mock interview"}</button>
    </div>}
  </section>;
}
