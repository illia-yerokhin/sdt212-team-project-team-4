import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job-Search Assistant | AI Career Copilot",
  description: "An AI chat assistant to check vacancy matches, tailor CVs, and prepare for interviews.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
