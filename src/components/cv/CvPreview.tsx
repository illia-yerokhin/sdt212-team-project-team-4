"use client";

import React from "react";
import { Profile } from "@/lib/cv/schema";
import { Mail, Phone, MapPin, Globe } from "lucide-react";

interface CvPreviewProps {
  profile: Profile;
}

export function CvPreview({ profile }: CvPreviewProps) {
  const { personalInfo, sections } = profile;

  // Filter out sections that have no non-empty entries
  const visibleSections = sections.filter((section) => {
    return section.entries.some((entry) => {
      const hasTitle = Boolean(entry.title?.value.trim());
      const hasOrg = Boolean(entry.organization?.value.trim());
      const hasLocation = Boolean(entry.location?.value.trim());
      const hasDates = Boolean(entry.startDate?.value.trim() || entry.endDate?.value.trim());
      const hasDesc = Boolean(entry.description?.value.trim());
      return hasTitle || hasOrg || hasLocation || hasDates || hasDesc;
    });
  });

  return (
    <div className="w-full flex justify-center py-2">
      <div
        id="cv-printable-preview"
        className="w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 p-8 md:p-12 shadow-md rounded-2xl border border-slate-200 print:border-none print:shadow-none print:rounded-none print:p-0 font-sans"
      >
        {/* Header / Personal Info */}
        <header className="border-b-2 border-slate-800 pb-6 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 uppercase">
            {personalInfo.fullName.value.trim() || "Your Full Name"}
          </h1>

          {/* Contact Details Bar */}
          <div className="flex flex-wrap items-center gap-y-2 gap-x-4 mt-3 text-xs text-slate-600">
            {personalInfo.email.value.trim() && (
              <div className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600 print:text-slate-800" />
                <span>{personalInfo.email.value}</span>
              </div>
            )}
            {personalInfo.phone.value.trim() && (
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-600 print:text-slate-800" />
                <span>{personalInfo.phone.value}</span>
              </div>
            )}
            {(personalInfo.city.value.trim() || personalInfo.country.value.trim()) && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600 print:text-slate-800" />
                <span>
                  {[personalInfo.city.value.trim(), personalInfo.country.value.trim()]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </div>
            )}
            {personalInfo.links.map((link) => {
              if (!link.value.trim()) return null;
              return (
                <div key={link.id} className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-600 print:text-slate-800" />
                  <span>{link.value}</span>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          {personalInfo.summary.value.trim() && (
            <div className="mt-4 text-xs md:text-sm text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-3">
              {personalInfo.summary.value}
            </div>
          )}
        </header>

        {/* Dynamic Sections (Work, Education, Skills, Custom) */}
        <div className="space-y-6">
          {visibleSections.map((section) => {
            const validEntries = section.entries.filter((entry) => {
              return (
                Boolean(entry.title?.value.trim()) ||
                Boolean(entry.organization?.value.trim()) ||
                Boolean(entry.location?.value.trim()) ||
                Boolean(entry.startDate?.value.trim()) ||
                Boolean(entry.endDate?.value.trim()) ||
                Boolean(entry.description?.value.trim())
              );
            });

            return (
              <section key={section.id} className="cv-section page-break-inside-avoid">
                <h2 className="text-sm font-bold uppercase tracking-wider text-blue-800 print:text-slate-900 border-b border-slate-300 pb-1 mb-3">
                  {section.title}
                </h2>

                <div className="space-y-4">
                  {validEntries.map((entry) => {
                    const dateRange = [entry.startDate?.value.trim(), entry.endDate?.value.trim()]
                      .filter(Boolean)
                      .join(" – ");

                    return (
                      <div key={entry.id} className="cv-entry text-xs leading-normal">
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                          <div className="font-semibold text-slate-900 text-sm">
                            {entry.title?.value.trim()}
                            {entry.organization?.value.trim() && (
                              <span className="font-medium text-slate-700">
                                {" "}
                                | {entry.organization.value.trim()}
                              </span>
                            )}
                          </div>
                          {dateRange && (
                            <span className="text-[11px] font-medium text-slate-500 flex-shrink-0">
                              {dateRange}
                            </span>
                          )}
                        </div>

                        {entry.location?.value.trim() && (
                          <div className="text-[11px] text-slate-500 mb-1">
                            {entry.location.value.trim()}
                          </div>
                        )}

                        {entry.description?.value.trim() && (
                          <div className="text-slate-700 whitespace-pre-line mt-1">
                            {entry.description.value.trim()}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
