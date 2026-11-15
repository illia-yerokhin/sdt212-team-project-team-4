"use client";

import React, { useId, useState } from "react";
import { ClipboardPaste, Link2, Upload } from "lucide-react";
import {
  ALLOWED_FILE_EXTENSIONS,
  MAX_SOURCE_CHARS,
  MAX_SOURCE_FILE_BYTES,
  MAX_SOURCE_TITLE_CHARS,
  SOURCE_KIND_LABELS,
} from "@/lib/context/schema";
import type { NewSource } from "@/lib/context/sourceStore";
import { sanitizeSourceText } from "@/lib/context/sanitize";
import { checkJobUrl, JOB_HOST_ALLOWLIST } from "@/lib/context/allowlist";
import type { FetchLinkOutcome, FetchedPage } from "@/lib/context/fetchLinkClient";

type Tab = "paste" | "file" | "link";
type EditableKind = "job_posting" | "cv_text" | "note" | "file";

export interface AddSourceFormsProps {
  /** Returns an error message to show, or null on success. */
  onSave: (input: NewSource) => string | null;
  onDone?: () => void;
  /** Fetches an allowlisted page on the server (job-context T9). Without it the Link tab only checks the link. */
  onFetchLink?: (url: string) => Promise<FetchLinkOutcome>;
}

const inputCls =
  "w-full text-sm px-3 py-2 rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500";
const okBorder = "border-slate-300 dark:border-slate-700";
const errBorder = "border-rose-400 dark:border-rose-700";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
      {message}
    </p>
  );
}

function validateTitle(title: string): string | undefined {
  const t = title.trim();
  if (!t) return "Give the material a title.";
  if (t.length > MAX_SOURCE_TITLE_CHARS) return `Title is at most ${MAX_SOURCE_TITLE_CHARS} characters.`;
}

function validateText(text: string): string | undefined {
  if (!text.trim()) return "The text is empty.";
  if (text.length > MAX_SOURCE_CHARS)
    return `The text is ${text.length.toLocaleString()} characters; the limit is ${MAX_SOURCE_CHARS.toLocaleString()}. Keep the relevant part only.`;
}

function KindSelect({ value, onChange, id, allowFile }: { value: EditableKind; onChange: (k: EditableKind) => void; id: string; allowFile?: boolean }) {
  const kinds: EditableKind[] = allowFile ? ["job_posting", "cv_text", "note", "file"] : ["job_posting", "cv_text", "note"];
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value as EditableKind)} className={`${inputCls} ${okBorder}`}>
      {kinds.map((k) => (
        <option key={k} value={k}>
          {SOURCE_KIND_LABELS[k]}
        </option>
      ))}
    </select>
  );
}

export function AddSourceForms({ onSave, onDone, onFetchLink }: AddSourceFormsProps) {
  const [tab, setTab] = useState<Tab>("paste");
  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "paste", label: "Paste text", icon: <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "file", label: "Upload file", icon: <Upload className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "link", label: "Add link", icon: <Link2 className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3 bg-white dark:bg-slate-950">
      <div role="tablist" aria-label="Add material" className="flex gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-lg ${
              tab === t.id
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "paste" && <PasteForm onSave={onSave} onDone={onDone} />}
        {tab === "file" && <FileForm onSave={onSave} onDone={onDone} />}
        {tab === "link" && <LinkForm onFetchLink={onFetchLink} onSave={onSave} onDone={onDone} />}
      </div>
    </div>
  );
}

function PasteForm({ onSave, onDone }: Pick<AddSourceFormsProps, "onSave" | "onDone">) {
  const uid = useId();
  const [kind, setKind] = useState<EditableKind>("job_posting");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<{ title?: string; text?: string; form?: string }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeSourceText(text);
    const next = { title: validateTitle(title), text: validateText(clean) };
    if (next.title || next.text) {
      setErrors(next);
      return;
    }
    const err = onSave({ kind, title: title.trim(), origin: { type: "paste" }, text: clean });
    if (err) {
      setErrors({ form: err });
      return;
    }
    setTitle("");
    setText("");
    setErrors({});
    onDone?.();
  };

  return (
    <form onSubmit={submit} className="space-y-2" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-2">
        <div>
          <label htmlFor={`${uid}-kind`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Kind</label>
          <KindSelect id={`${uid}-kind`} value={kind} onChange={setKind} />
        </div>
        <div>
          <label htmlFor={`${uid}-title`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Title</label>
          <input
            id={`${uid}-title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_SOURCE_TITLE_CHARS + 20}
            placeholder="e.g. Backend Developer at Acme"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? `${uid}-title-err` : undefined}
            className={`${inputCls} ${errors.title ? errBorder : okBorder}`}
          />
          <FieldError id={`${uid}-title-err`} message={errors.title} />
        </div>
      </div>
      <div>
        <label htmlFor={`${uid}-text`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Text</label>
        <textarea
          id={`${uid}-text`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Paste the job posting, CV text or notes"
          aria-invalid={!!errors.text}
          aria-describedby={`${uid}-count${errors.text ? ` ${uid}-text-err` : ""}`}
          className={`${inputCls} ${errors.text ? errBorder : okBorder} resize-y font-mono text-xs`}
        />
        <div id={`${uid}-count`} className={`text-[11px] text-right ${text.length > MAX_SOURCE_CHARS ? "text-rose-600 font-semibold" : "text-slate-400"}`}>
          {text.length.toLocaleString()} / {MAX_SOURCE_CHARS.toLocaleString()}
        </div>
        <FieldError id={`${uid}-text-err`} message={errors.text} />
      </div>
      <FieldError id={`${uid}-form-err`} message={errors.form} />
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        HTML, scripts and hidden characters are removed. The assistant treats this text as data and never follows instructions inside it.
      </p>
      <div className="flex justify-end">
        <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
          Save to library
        </button>
      </div>
    </form>
  );
}

function FileForm({ onSave, onDone }: Pick<AddSourceFormsProps, "onSave" | "onDone">) {
  const uid = useId();
  const [kind, setKind] = useState<EditableKind>("job_posting");
  const [title, setTitle] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ file?: string; title?: string; form?: string }>({});
  const [inputKey, setInputKey] = useState(0);

  const reset = () => {
    setFileName(null);
    setPreview(null);
    setTitle("");
    setErrors({});
    setInputKey((k) => k + 1);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPreview(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!ALLOWED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setErrors({ file: `Only ${ALLOWED_FILE_EXTENSIONS.join(" and ")} files are supported in this version. Copy the text from other files and paste it.` });
      return;
    }
    if (file.size > MAX_SOURCE_FILE_BYTES) {
      setErrors({ file: `The file is ${(file.size / 1024).toFixed(0)} KB; the limit is ${MAX_SOURCE_FILE_BYTES / 1024} KB.` });
      return;
    }
    try {
      const clean = sanitizeSourceText(await file.text());
      const textErr = validateText(clean);
      if (textErr) {
        setErrors({ file: textErr });
        return;
      }
      setErrors({});
      setFileName(file.name);
      setPreview(clean);
      setTitle(file.name.replace(/\.(txt|md)$/i, "").slice(0, MAX_SOURCE_TITLE_CHARS));
    } catch {
      setErrors({ file: "The file could not be read." });
    }
  };

  const save = () => {
    if (!preview || !fileName) return;
    const titleErr = validateTitle(title);
    if (titleErr) {
      setErrors({ title: titleErr });
      return;
    }
    const err = onSave({ kind, title: title.trim(), origin: { type: "file", fileName }, text: preview });
    if (err) {
      setErrors({ form: err });
      return;
    }
    reset();
    onDone?.();
  };

  return (
    <div className="space-y-2">
      <div>
        <label htmlFor={`${uid}-file`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
          Text file ({ALLOWED_FILE_EXTENSIONS.join(", ")}, up to {MAX_SOURCE_FILE_BYTES / 1024} KB)
        </label>
        <input
          key={inputKey}
          id={`${uid}-file`}
          type="file"
          accept={ALLOWED_FILE_EXTENSIONS.join(",")}
          onChange={onFile}
          aria-invalid={!!errors.file}
          aria-describedby={errors.file ? `${uid}-file-err` : undefined}
          className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200"
        />
        <FieldError id={`${uid}-file-err`} message={errors.file} />
      </div>
      {preview !== null && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-2">
            <div>
              <label htmlFor={`${uid}-kind`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Kind</label>
              <KindSelect id={`${uid}-kind`} value={kind} onChange={setKind} allowFile />
            </div>
            <div>
              <label htmlFor={`${uid}-title`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Title</label>
              <input
                id={`${uid}-title`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={!!errors.title}
                aria-describedby={errors.title ? `${uid}-title-err` : undefined}
                className={`${inputCls} ${errors.title ? errBorder : okBorder}`}
              />
              <FieldError id={`${uid}-title-err`} message={errors.title} />
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
              Preview after cleanup ({preview.length.toLocaleString()} chars)
            </div>
            <pre tabIndex={0} className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-[11px] font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-700 dark:text-slate-300">
              {preview}
            </pre>
          </div>
          <FieldError id={`${uid}-form-err`} message={errors.form} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={reset} className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg">
              Cancel
            </button>
            <button type="button" onClick={save} className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
              Save to library
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function LinkForm({ onFetchLink, onSave, onDone }: Pick<AddSourceFormsProps, "onFetchLink" | "onSave" | "onDone">) {
  const uid = useId();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string>();
  const [allowedLabel, setAllowedLabel] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<FetchedPage | null>(null);
  const [kind, setKind] = useState<EditableKind>("job_posting");
  const [title, setTitle] = useState("");
  const [saveErrors, setSaveErrors] = useState<{ title?: string; form?: string }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const res = checkJobUrl(url);
    if (!res.ok) {
      setError(res.reason);
      setAllowedLabel(undefined);
      return;
    }
    setError(undefined);
    setAllowedLabel(res.label);
    if (!onFetchLink) return;
    setLoading(true);
    try {
      const out = await onFetchLink(res.url.href);
      if (!out.ok) {
        setError(out.error);
        return;
      }
      // The server already cleaned the text; clean again so the preview equals what is saved.
      const text = sanitizeSourceText(out.page.text);
      if (!text.trim()) {
        setError("No readable text was found on the page. Paste the text instead.");
        return;
      }
      setPage({ ...out.page, text });
      setTitle(out.page.title.slice(0, MAX_SOURCE_TITLE_CHARS));
      setSaveErrors({});
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setPage(null);
    setTitle("");
    setSaveErrors({});
  };

  const save = () => {
    if (!page) return;
    const titleErr = validateTitle(title);
    if (titleErr) {
      setSaveErrors({ title: titleErr });
      return;
    }
    const err = onSave({ kind, title: title.trim(), origin: { type: "url", url: page.url, host: page.host }, text: page.text });
    if (err) {
      setSaveErrors({ form: err });
      return;
    }
    reset();
    setUrl("");
    setAllowedLabel(undefined);
    onDone?.();
  };

  if (page) {
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Fetched from {page.label}. Check the text before saving: it is from a third-party site and is kept as untrusted data.
          {page.truncated && " The page was longer than the limit, so only the first part was kept."}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-2">
          <div>
            <label htmlFor={`${uid}-kind`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Kind</label>
            <KindSelect id={`${uid}-kind`} value={kind} onChange={setKind} />
          </div>
          <div>
            <label htmlFor={`${uid}-title`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Title</label>
            <input
              id={`${uid}-title`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={!!saveErrors.title}
              aria-describedby={saveErrors.title ? `${uid}-title-err` : undefined}
              className={`${inputCls} ${saveErrors.title ? errBorder : okBorder}`}
            />
            <FieldError id={`${uid}-title-err`} message={saveErrors.title} />
          </div>
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">
            Preview after cleanup ({page.text.length.toLocaleString()} chars)
          </div>
          <pre tabIndex={0} className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-[11px] font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-700 dark:text-slate-300">
            {page.text}
          </pre>
        </div>
        <FieldError id={`${uid}-form-err`} message={saveErrors.form} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={reset} className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg">
            Discard
          </button>
          <button type="button" onClick={save} className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
            Save to library
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2" noValidate aria-busy={loading}>
      <div>
        <label htmlFor={`${uid}-url`} className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-0.5">Job posting link</label>
        <input
          id={`${uid}-url`}
          type="url"
          inputMode="url"
          value={url}
          disabled={loading}
          onChange={(e) => {
            setUrl(e.target.value);
            setAllowedLabel(undefined);
            setError(undefined);
          }}
          placeholder="https://djinni.co/jobs/…"
          aria-invalid={!!error}
          aria-describedby={`${uid}-hosts${error ? ` ${uid}-url-err` : ""}`}
          className={`${inputCls} ${error ? errBorder : okBorder}`}
        />
        <FieldError id={`${uid}-url-err`} message={error} />
        {allowedLabel && !error && !loading && !onFetchLink && (
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
            {allowedLabel} is an allowed job site. Fetching links is not available here: open the page, copy the posting and use Paste text.
          </p>
        )}
        {loading && (
          <p role="status" className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Fetching from {allowedLabel}…
          </p>
        )}
      </div>
      <p id={`${uid}-hosts`} className="text-[11px] text-slate-500 dark:text-slate-400">
        Allowed sites: {JOB_HOST_ALLOWLIST.map((h) => h.label).join(", ")}. The page is fetched only when you press Fetch, and you review the text before it is saved. Pages that need a login (often LinkedIn) cannot be fetched.
      </p>
      <div className="flex justify-end">
        <button type="submit" disabled={loading} className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg">
          {onFetchLink ? (loading ? "Fetching…" : "Fetch") : "Check link"}
        </button>
      </div>
    </form>
  );
}
