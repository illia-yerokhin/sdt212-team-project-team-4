"use client";

import React, { useState, useRef } from "react";
import { Profile } from "@/lib/cv/schema";
import { downloadProfileFile, validateAndParseImportedJson } from "@/lib/cv/exportImport";
import { ConfirmDialog } from "../ConfirmDialog";
import { DeleteProfileDialog } from "./DeleteProfileDialog";
import { Printer, Download, Upload, Trash2, AlertTriangle } from "lucide-react";

interface ImportExportMenuProps {
  profile: Profile;
  isFullNameValid: boolean;
  onImportProfile: (imported: Profile) => void;
  onDeleteProfile: () => void;
}

export function ImportExportMenu({
  profile,
  isFullNameValid,
  onImportProfile,
  onDeleteProfile,
}: ImportExportMenuProps) {
  const [isExportWarnOpen, setIsExportWarnOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [pendingImportProfile, setPendingImportProfile] = useState<Profile | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePrint = () => {
    if (!isFullNameValid) return;
    window.print();
  };

  const handleExportConfirm = () => {
    downloadProfileFile(profile);
    setIsExportWarnOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError(null);
    const reader = new FileReader();

    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content !== "string") {
        setImportError("Could not read file contents.");
        return;
      }

      const result = validateAndParseImportedJson(content);
      if (!result.success || !result.profile) {
        setImportError(result.error || "Failed to validate imported profile.");
        return;
      }

      // Ask for confirmation before replacing existing profile
      setPendingImportProfile(result.profile);
    };

    reader.onerror = () => {
      setImportError("Error occurred while reading the file.");
    };

    reader.readAsText(file);
    // Reset input
    e.target.value = "";
  };

  const handleImportConfirm = () => {
    if (pendingImportProfile) {
      onImportProfile(pendingImportProfile);
      setPendingImportProfile(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Print / Save as PDF */}
      <button
        type="button"
        onClick={handlePrint}
        disabled={!isFullNameValid}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl transition shadow-sm ${
          isFullNameValid
            ? "bg-blue-600 hover:bg-blue-700 text-white"
            : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed"
        }`}
        title={isFullNameValid ? "Print or Save as PDF" : "Full name is required before printing"}
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print / Save as PDF</span>
      </button>

      {/* Export JSON */}
      <button
        type="button"
        onClick={() => setIsExportWarnOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl transition"
        title="Export Profile as JSON"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Export JSON</span>
      </button>

      {/* Import JSON */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl transition"
        title="Import Profile from JSON file"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>Import JSON</span>
      </button>

      {/* Delete Profile */}
      <button
        type="button"
        onClick={() => setIsDeleteOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900 rounded-xl transition"
        title="Delete profile"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete Profile</span>
      </button>

      {/* Import Error Message */}
      {importError && (
        <div className="w-full text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center gap-2 mt-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{importError}</span>
        </div>
      )}

      {/* Export Privacy Warning Dialog */}
      <ConfirmDialog
        isOpen={isExportWarnOpen}
        title="Export Profile Warning"
        message="Notice: The downloaded JSON file will contain your actual unredacted profile information (including fields marked as private). Ensure you store this file securely."
        confirmLabel="Download JSON"
        cancelLabel="Cancel"
        isDestructive={false}
        onConfirm={handleExportConfirm}
        onCancel={() => setIsExportWarnOpen(false)}
      />

      {/* Import Overwrite Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingImportProfile)}
        title="Replace Current Profile"
        message="Importing this file will replace your current profile in this browser. Are you sure you want to proceed?"
        confirmLabel="Import and Replace"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={handleImportConfirm}
        onCancel={() => setPendingImportProfile(null)}
      />

      {/* Delete Profile Dialog */}
      <DeleteProfileDialog
        isOpen={isDeleteOpen}
        onConfirm={() => {
          onDeleteProfile();
          setIsDeleteOpen(false);
        }}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}
