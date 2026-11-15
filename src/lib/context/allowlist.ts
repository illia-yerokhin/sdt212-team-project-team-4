/**
 * Job sites from which a link may be fetched. Proposal; each site's terms and
 * robots rules must be checked before relying on it (open question in the spec).
 * `pathPrefix` narrows a host to its job pages.
 */
export interface AllowedJobHost {
  host: string;
  pathPrefix?: string;
  label: string;
}

export const JOB_HOST_ALLOWLIST: readonly AllowedJobHost[] = [
  { host: "www.linkedin.com", pathPrefix: "/jobs/", label: "LinkedIn Jobs" },
  { host: "djinni.co", pathPrefix: "/jobs/", label: "Djinni" },
  { host: "jobs.dou.ua", label: "DOU Jobs" },
  { host: "www.work.ua", pathPrefix: "/jobs/", label: "Work.ua" },
  { host: "robota.ua", label: "robota.ua" },
  { host: "boards.greenhouse.io", label: "Greenhouse" },
  { host: "jobs.lever.co", label: "Lever" },
];

export type JobUrlCheck =
  | { ok: true; url: URL; host: string; label: string }
  | { ok: false; reason: string };

export function checkJobUrl(raw: string): JobUrlCheck {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { ok: false, reason: "Enter a link." };
  if (trimmed.length > 2048) return { ok: false, reason: "The link is too long." };

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, reason: "This is not a valid link." };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "Only https links are allowed." };
  if (url.username || url.password) return { ok: false, reason: "Links with credentials are not allowed." };
  if (url.port) return { ok: false, reason: "Links with a custom port are not allowed." };

  const host = url.hostname.toLowerCase();
  const entry = JOB_HOST_ALLOWLIST.find((e) => e.host === host);
  if (!entry) {
    return { ok: false, reason: `${host} is not in the list of allowed job sites. Paste the text instead.` };
  }
  if (entry.pathPrefix && !url.pathname.startsWith(entry.pathPrefix)) {
    return { ok: false, reason: `Only ${entry.label} job pages are allowed (${entry.host}${entry.pathPrefix}…).` };
  }
  return { ok: true, url, host, label: entry.label };
}

export function isAllowedJobUrl(raw: string): boolean {
  return checkJobUrl(raw).ok;
}
