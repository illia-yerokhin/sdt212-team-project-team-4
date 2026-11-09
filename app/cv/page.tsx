import React from "react";
import { Metadata } from "next";
import { CvWorkspace } from "@/components/cv/CvWorkspace";
import "@/styles/cv-print.css";

export const metadata: Metadata = {
  title: "CV & Profile Builder | Job-Search Assistant",
  description: "Build your Europass-style CV and profile locally with field-level privacy redaction.",
};

export default function CvPage() {
  return <CvWorkspace />;
}
