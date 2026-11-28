"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { FileText, X } from "lucide-react";
import { describeEvidence, type CvEvidence } from "@/lib/skills/evidence";

interface Props {
  refs: string[];
  evidence: CvEvidence[];
  label: React.ReactNode;
}

/**
 * A cited CV entry shown as a chip. Clicking it opens a card with the CV section,
 * the entry and the exact text of each field the answer used. The card is rendered
 * in a portal with a fixed position, so tables with horizontal scroll do not clip it.
 */
export function EvidenceChip({ refs, evidence, label }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const chipRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const groups = describeEvidence(refs, evidence);

  useLayoutEffect(() => {
    if (!open || !chipRef.current || !cardRef.current) return;
    const chip = chipRef.current.getBoundingClientRect();
    const card = cardRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, chip.left), window.innerWidth - card.width - 8);
    const below = chip.bottom + 6;
    const top = below + card.height > window.innerHeight - 8 ? Math.max(8, chip.top - card.height - 6) : below;
    setPos({ left, top });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!cardRef.current?.contains(t) && !chipRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); chipRef.current?.focus(); }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  if (!groups.length) return <>{label}</>;

  return (
    <>
      <button
        ref={chipRef}
        type="button"
        onClick={() => { setPos(null); setOpen((v) => !v); }}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Show what was used from your CV"
        className="not-prose inline-flex max-w-full items-center gap-1 rounded-full border border-blue-200 bg-blue-50 py-0.5 pl-1.5 pr-2 align-middle text-[11px] leading-4 text-blue-800 hover:border-blue-500 aria-expanded:border-blue-500 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
      >
        <FileText className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
        <span className="max-w-[16rem] truncate">{label}</span>
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={cardRef}
          role="dialog"
          aria-label="CV evidence"
          style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
          className="fixed z-[60] w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <div className="mb-2 flex items-center justify-between font-semibold">
            <span>From your CV</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {groups.map((g) => (
            <div key={g.key} className="mb-2">
              <p className="mb-1.5 text-[11px] text-slate-500 dark:text-slate-400">{g.entry ? `${g.section} › ${g.entry}` : g.section}</p>
              {g.fields.map((f) => (
                <div key={f.ref} className="mb-1.5">
                  <p className="mb-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{f.name}</p>
                  <p className="whitespace-pre-wrap rounded-md bg-slate-50 px-2 py-1.5 leading-relaxed dark:bg-slate-950">{f.text}</p>
                </div>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
            <Link href="/cv" className="text-blue-600 underline dark:text-blue-400">Open in CV builder</Link>
            <span className="truncate font-mono text-[10px] text-slate-400" title={refs.join(", ")}>{refs.join(", ")}</span>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
