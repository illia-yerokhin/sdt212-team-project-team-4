"use client";

import { useState } from "react";
import { DEFAULT_SETTINGS, saveSettings, type AppSettings } from "@/lib/settings";
import { ModelIdSchema, ProviderConnectionSchema } from "@/lib/providerConfig";

const fieldClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

export function ProviderConnectionSettings({ settings, onApplied }: { settings: AppSettings; onApplied: (settings: AppSettings) => void }) {
  const [kind, setKind] = useState(settings.connection.kind);
  const [baseUrl, setBaseUrl] = useState(settings.connection.kind === "custom" ? settings.connection.baseUrl : "");
  const [model, setModel] = useState(settings.connection.kind === "custom" ? settings.selectedModel : "");
  const [supportsTools, setSupportsTools] = useState(settings.connection.kind === "custom" && settings.connection.supportsTools);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const apply = () => {
    setSaved(false);
    const connection = ProviderConnectionSchema.safeParse(kind === "openrouter" ? { kind } : { kind, baseUrl, supportsTools });
    const modelId = ModelIdSchema.safeParse(kind === "custom" ? model : settings.connection.kind === "openrouter" ? settings.selectedModel : DEFAULT_SETTINGS.selectedModel);
    if (!connection.success || !modelId.success) { setError("Enter a public HTTPS API base and the exact model ID. Use the base path (often /v1), without /chat/completions."); return; }
    const updated = { ...settings, connection: connection.data, selectedModel: modelId.data };
    if (!saveSettings(updated)) { setError("Connection settings could not be saved. Check browser storage permissions."); return; }
    onApplied(updated);
    setError("");
    setSaved(true);
  };

  return <section aria-label="API connection settings" className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
    <h3 className="text-sm font-semibold">API connection</h3>
    <label className="block space-y-1 text-xs font-medium">Provider
      <select aria-label="API provider" className={fieldClass} value={kind} onChange={(event) => { setKind(event.target.value as typeof kind); setSaved(false); }}>
        <option value="openrouter">OpenRouter</option>
        <option value="custom">Custom OpenAI-compatible API</option>
      </select>
    </label>
    {kind === "custom" && <>
      <label className="block space-y-1 text-xs font-medium">API Base URL
        <input aria-label="API Base URL" type="url" autoComplete="off" className={fieldClass} placeholder="https://api.your-provider.com/v1" value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setSaved(false); }} />
      </label>
      <label className="block space-y-1 text-xs font-medium">Model ID
        <input aria-label="Custom API model ID" autoComplete="off" className={fieldClass} placeholder="Exact model ID from your provider" value={model} onChange={(event) => { setModel(event.target.value); setSaved(false); }} />
      </label>
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={supportsTools} onChange={(event) => { setSupportsTools(event.target.checked); setSaved(false); }} />Enable tool calling for this model (only if supported by your provider)</label>
      <p className="text-xs leading-5 text-slate-500">Requires Bearer API keys, GET /models and streaming POST /chat/completions. Public HTTPS endpoints on port 443 are supported. Local/private-network servers and other API protocols are not supported.</p>
    </>}
    <p className="text-xs leading-5 text-slate-500">Changing provider or Base URL requires a key for that connection. Chat, RAG answers, career skills and quiz grading use the applied provider and model. Your messages and shared materials are sent to that provider when you use AI.</p>
    {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
    {saved && <p role="status" className="text-xs text-blue-700 dark:text-blue-300">Connection settings applied. Connect a key if prompted.</p>}
    <button type="button" onClick={apply} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700">Apply connection</button>
  </section>;
}
