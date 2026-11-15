"use client";

import React, { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, ExternalLink, Loader2, Search, Trash2 } from "lucide-react";
import { fetchDouVacancies } from "@/lib/jobs/client";
import { buildDouSearchUrl, Vacancy } from "@/lib/jobs/schema";
import { vacancyStore, VACANCIES_CHANGED_EVENT } from "@/lib/jobs/store";
import { searchVacancies } from "@/lib/rag/search";
import { useTheme } from "@/hooks/useTheme";
import { ConfirmDialog } from "../ConfirmDialog";

const fieldClass = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50";

export function VacanciesWorkspace() {
  useTheme();
  const [jobs, setJobs] = useState<Vacancy[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [clearOpen, setClearOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    const refresh = () => { setJobs(vacancyStore.list()); setLoaded(true); };
    refresh();
    window.addEventListener(VACANCIES_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => { controller.current?.abort(); window.removeEventListener(VACANCIES_CHANGED_EVENT, refresh); window.removeEventListener("storage", refresh); };
  }, []);

  const search = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setNotice(""); setWarnings([]); setBusy(true);
    const request = new AbortController(); controller.current = request;
    try {
      const result = await fetchDouVacancies({ query, limit }, request.signal);
      if (request.signal.aborted) return;
      if (result.vacancies.length) vacancyStore.upsert(result.vacancies);
      setWarnings(result.warnings);
      setNotice(result.vacancies.length ? `${result.vacancies.length} vacancies downloaded from DOU and added to RAG. Existing source URLs were updated.` : "No matching vacancies were returned by DOU. Your collection was not changed.");
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : "DOU search failed.");
    } finally { setBusy(false); controller.current = null; }
  };
  const preview = searchVacancies(jobs, localQuery);

  return <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
      <div className="flex items-center gap-3"><BriefcaseBusiness className="h-6 w-6 text-blue-600" /><h1 className="text-lg font-semibold">DOU vacancies</h1></div>
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400"><ArrowLeft className="h-4 w-4" />Back to chat</Link>
    </div></header>
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-8">
      <div><h2 className="text-2xl font-semibold tracking-tight">Find vacancies. Ask better questions.</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">Search DOU’s public vacancy feed and automatically add descriptions to your local knowledge collection. The assistant retrieves relevant passages and links to the original vacancies.</p>
        <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">Automatic RSS import · No extensions or copy/paste · No AI key needed to search</p>
      </div>
      <section aria-labelledby="search-heading" className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 id="search-heading" className="font-semibold">Search DOU</h2>
        <form onSubmit={search} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="min-w-48 flex-1 space-y-1 text-xs font-medium">Job title or technology<input className={fieldClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Python, React, QA…" minLength={2} maxLength={100} required disabled={busy} /></label>
          <label className="space-y-1 text-xs font-medium">Vacancies<select className={fieldClass} value={limit} onChange={(event) => setLimit(Number(event.target.value))} disabled={busy}>{[3, 5, 10].map((number) => <option key={number} value={number}>{number}</option>)}</select></label>
          <button className={buttonClass} disabled={busy} type="submit">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}{busy ? "Searching…" : "Search and add to RAG"}</button>
          {busy && <button type="button" className="px-3 py-2 text-sm text-slate-600 dark:text-slate-300" onClick={() => controller.current?.abort()}>Cancel</button>}
        </form>
        <p className="mt-3 text-xs leading-5 text-slate-500">Search terms go to DOU through this app’s server. Your CV and AI key are not sent to DOU. Results cover the matching vacancies available in the RSS feed, not DOU’s entire archive.</p>
        {query.trim().length >= 2 && <a className="mt-3 inline-flex items-center gap-1 text-xs text-blue-600 underline dark:text-blue-400" href={buildDouSearchUrl(query)} target="_blank" rel="noopener noreferrer">View this search on DOU<ExternalLink className="h-3 w-3" /></a>}
      </section>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">{notice}</div>}
      {warnings.map((warning) => <p key={warning} className="text-sm text-amber-700 dark:text-amber-300">{warning}</p>)}
      <section aria-labelledby="collection-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="collection-heading" className="text-lg font-semibold">Local RAG collection <span className="text-slate-500">({jobs.length}/100)</span></h2>
          <div className="flex items-center gap-4"><Link href="/" className="text-sm font-medium text-blue-600 dark:text-blue-400">Ask about saved vacancies →</Link>{jobs.length > 0 && <button type="button" onClick={() => setClearOpen(true)} className="text-xs text-rose-600 dark:text-rose-400">Clear collection</button>}</div>
        </div>
        <p className="text-xs leading-5 text-slate-500">Descriptions stay in this browser. Only retrieved passages and source metadata are sent to your chosen AI provider when you chat. Snapshots may become outdated; verify current availability on the original page.</p>
        {!loaded ? <p className="text-sm text-slate-500">Loading your collection…</p> : !jobs.length ? <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">Your collection is empty. Search DOU to add vacancies automatically.</div> : <div className="grid gap-4 md:grid-cols-2">{jobs.map((job) => <article key={job.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3"><h3 className="font-semibold"><a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline dark:text-blue-400">{job.title} ↗</a></h3><button type="button" aria-label={`Remove ${job.title} from RAG`} className="p-1 text-slate-400 hover:text-rose-600" onClick={() => { try { vacancyStore.remove(job.id); } catch (failure) { setError(String(failure)); } }}><Trash2 className="h-4 w-4" /></button></div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{[job.company, job.location, job.salary].filter(Boolean).join(" · ") || "See the original vacancy for details"}</p>
          <p className="mt-2 text-xs text-slate-500">{job.source === "dou.ua" ? "DOU" : "Work.ua"} · {job.importedManually ? "Imported" : "Downloaded"} {new Date(job.fetchedAt).toLocaleString("en-GB")}</p>
          <details className="mt-3 text-sm"><summary className="cursor-pointer text-slate-500">View indexed description</summary><p className="mt-2 whitespace-pre-wrap leading-6">{job.description}</p></details>
        </article>)}</div>}
      </section>
      {jobs.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-semibold">Try retrieval without an AI key</h2>
        <form onSubmit={(event) => { event.preventDefault(); setPreviewed(true); }} className="mt-3 flex flex-wrap gap-3"><input aria-label="Search indexed vacancy descriptions" className={`${fieldClass} min-w-48 flex-1`} placeholder="Docker, SQL, React…" value={localQuery} onChange={(event) => { setLocalQuery(event.target.value); setPreviewed(false); }} maxLength={500} required /><button className={buttonClass} type="submit">Find passages</button></form>
        {previewed && <div aria-live="polite" className="mt-4 space-y-3">{preview.fragments.length ? preview.fragments.map((fragment) => <blockquote key={fragment.chunkId} className="border-l-2 border-blue-300 pl-3 text-sm"><a href={fragment.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 underline">{fragment.title}</a><p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-400">{fragment.text}</p></blockquote>) : <p className="text-sm text-slate-500">No supporting passages found. Try a term used in the original description.</p>}</div>}
      </section>}
    </div>
    <ConfirmDialog isOpen={clearOpen} title="Clear vacancy collection" message="Remove all saved descriptions from RAG on this browser? Existing chat answers and their source links will remain." confirmLabel="Clear collection" onCancel={() => setClearOpen(false)} onConfirm={() => { try { vacancyStore.clear(); setClearOpen(false); } catch (failure) { setError(String(failure)); setClearOpen(false); } }} />
  </main>;
}
