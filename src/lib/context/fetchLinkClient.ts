/** Browser side of the "Add link" fetch (job-context T9). */
export interface FetchedPage {
  url: string;
  host: string;
  label: string;
  title: string;
  text: string;
  truncated: boolean;
}

export type FetchLinkOutcome = { ok: true; page: FetchedPage } | { ok: false; error: string };

export async function fetchLinkViaServer(url: string, signal?: AbortSignal): Promise<FetchLinkOutcome> {
  try {
    const res = await fetch("/api/context/fetch-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      signal,
    });
    const data = await res.json().catch(() => null);
    if (data && data.ok === true && typeof data.text === "string") {
      const { url: u, host, label, title, text, truncated } = data;
      return { ok: true, page: { url: u, host, label, title, text, truncated: !!truncated } };
    }
    return { ok: false, error: (data && typeof data.error === "string" && data.error) || `The page could not be fetched (status ${res.status}).` };
  } catch {
    return { ok: false, error: "The page could not be fetched. Check your connection or paste the text instead." };
  }
}
