"use client";

import React, { useState, useEffect } from "react";
import { DEFAULT_MODELS, AppSettings, getSettings, saveSettings } from "@/lib/settings";
import { X, Key, Trash2, Cpu, AlertCircle, Check, Sun, Moon } from "lucide-react";
import { ProviderConnectionSettings } from "./ProviderConnectionSettings";

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  maskedKey: string;
  isRemembered: boolean;
  onRemoveKey: () => void;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
}

export function SettingsDialog({
  isOpen,
  onClose,
  maskedKey,
  isRemembered,
  onRemoveKey,
  theme = "light",
  onToggleTheme,
}: SettingsDialogProps) {
  const [settings, setSettingsState] = useState<AppSettings>(getSettings());
  const [customModel, setCustomModel] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const current = getSettings();
      setSettingsState(current);
      const isKnown = DEFAULT_MODELS.some((m) => m.id === current.selectedModel);
      if (isKnown) {
        setIsCustom(false);
        setCustomModel("");
      } else {
        setIsCustom(true);
        setCustomModel(current.selectedModel);
      }
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeModelOption = DEFAULT_MODELS.find((m) => m.id === settings.selectedModel);
  const supportsTools = isCustom ? false : Boolean(activeModelOption?.tools);

  const handleModelChange = (modelId: string) => {
    if (modelId === "custom") {
      setIsCustom(true);
      const updated = { ...settings, selectedModel: customModel || "custom/model-id" };
      setSettingsState(updated);
      saveSettings(updated);
    } else {
      setIsCustom(false);
      const updated = { ...settings, selectedModel: modelId };
      setSettingsState(updated);
      saveSettings(updated);
      showSavedToast();
    }
  };

  const handleCustomModelSave = () => {
    const trimmed = customModel.trim();
    if (!trimmed) return;
    const updated = { ...settings, selectedModel: trimmed };
    setSettingsState(updated);
    saveSettings(updated);
    showSavedToast();
  };

  const showSavedToast = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 transition-colors"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-6 text-slate-800 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h2 id="settings-title" className="text-lg font-semibold">
            Assistant Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Section */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Color Theme</span>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg transition border border-slate-200 dark:border-slate-700"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-slate-600" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Currently using <strong>{theme === "dark" ? "Dark Theme" : "Light Theme"}</strong>. Interface elements remain consistently styled.
          </p>
        </div>

        <ProviderConnectionSettings key={`${settings.connection.kind}:${settings.connection.kind === "custom" ? settings.connection.baseUrl : ""}:${settings.selectedModel}`} settings={settings} onApplied={(updated) => {
          setSettingsState(updated);
          setIsCustom(!DEFAULT_MODELS.some((model) => model.id === updated.selectedModel));
          setCustomModel(updated.selectedModel);
          showSavedToast();
        }} />

        {/* API Key Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
              <Key className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Connected API Key</span>
            </span>
            {isRemembered && (
              <span className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-medium border border-slate-200 dark:border-slate-700">
                Saved in localStorage
              </span>
            )}
          </div>

          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-sm text-slate-700 dark:text-slate-300">
              {maskedKey || "No key connected"}
            </span>
            {maskedKey && (
              <button
                type="button"
                onClick={() => {
                  onRemoveKey();
                  onClose();
                }}
                className="flex items-center gap-1 px-3 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900 rounded-lg transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Key</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Your key is forwarded through this app's server only to the API provider configured above.
          </p>
        </div>

        {/* Model Selection Section */}
        {settings.connection.kind === "openrouter" && <div className="space-y-3">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
            <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>AI Model Selection</span>
          </span>

          <div className="space-y-2">
            {DEFAULT_MODELS.map((model) => {
              const isSelected = !isCustom && settings.selectedModel === model.id;
              return (
                <div
                  key={model.id}
                  onClick={() => handleModelChange(model.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-start justify-between ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-500"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{model.name}</span>
                      {model.isFree && (
                        <span className="px-1.5 py-0.5 text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold rounded">
                          FREE
                        </span>
                      )}
                      {model.tools ? (
                        <span className="px-1.5 py-0.5 text-[10px] bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-medium rounded">
                          Tools Ready
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium rounded">
                          Chat Only
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{model.description}</div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" />}
                </div>
              );
            })}

            {/* Custom Model Option */}
            <div
              onClick={() => handleModelChange("custom")}
              className={`p-3 rounded-xl border cursor-pointer transition ${
                isCustom
                  ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-500"
                  : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40"
              }`}
            >
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Custom OpenRouter Model ID</div>
              {isCustom && (
                <div className="flex gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                    placeholder="e.g. meta-llama/llama-3-8b-instruct"
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleCustomModelSave}
                    className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          </div>

          {!supportsTools && (
            <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 p-2.5 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                Notice: The currently selected model does not support tool calling. The assistant will operate in text chat mode.
              </span>
            </div>
          )}
        </div>

        }
        {/* Billing Statement */}
        <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-300">Billing & Pricing Notice</div>
          <p className="text-[11px] leading-relaxed">
            Requests use your account with the selected provider. Custom API pricing, credits and model access are determined by that provider. OpenRouter models marked FREE use its free tier and may have limits.
          </p>
        </div>

        {savedSuccess && (
          <div className="text-center text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900">
            Settings saved successfully!
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-medium rounded-xl transition shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
