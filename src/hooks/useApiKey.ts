"use client";

import { useState, useEffect, useCallback } from "react";
import { getKey, saveKey, removeKey as removeKeyFromStore, isKeyRemembered, maskKey } from "@/lib/keyStore";
import { validateKeyFormat, connectionIdentity } from "@/lib/providerConfig";
import { getSettings, SETTINGS_CHANGED_EVENT } from "@/lib/settings";
import { ChatError } from "@/lib/types";

export function useApiKey() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isRemembered, setIsRemembered] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testError, setTestError] = useState<ChatError | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setApiKey(getKey());
      setIsRemembered(isKeyRemembered());
      setTestError(null);
      setIsInitialized(true);
    };
    refresh();
    window.addEventListener(SETTINGS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener(SETTINGS_CHANGED_EVENT, refresh); window.removeEventListener("storage", refresh); };
  }, []);

  const testAndSaveKey = useCallback(
    async (rawKey: string, remember: boolean): Promise<{ success: boolean; error?: string }> => {
      const cleanKey = rawKey.trim();
      if (!cleanKey) {
        return { success: false, error: "Please enter an API key." };
      }

      setIsTesting(true);
      setTestError(null);
      const settings = getSettings();
      const owner = connectionIdentity(settings.connection);

      try {
        const res = await fetch("/api/key-check", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cleanKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ connection: settings.connection, model: settings.selectedModel }),
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          const errMsg = data.message || data.error || "Failed to verify the API connection.";
          setTestError({
            kind: data.kind || "invalid_key",
            message: errMsg,
            isKeyError: true,
          });
          return { success: false, error: errMsg };
        }

        // The endpoint check succeeded; model-generation permissions can differ.
        if (connectionIdentity(getSettings().connection) !== owner) {
          const error = "Connection settings changed during verification. Test the key again.";
          setTestError({ kind: "validation_error", message: error });
          return { success: false, error };
        }
        if (!saveKey(cleanKey, remember, owner)) {
          const error = "The key could not be saved in browser storage.";
          setTestError({ kind: "validation_error", message: error });
          return { success: false, error };
        }
        setApiKey(cleanKey);
        setIsRemembered(remember);
        return { success: true };
      } catch (err: any) {
        const errMsg = "Network failure while verifying API key. Please check your connection.";
        setTestError({
          kind: "network_error",
          message: errMsg,
        });
        return { success: false, error: errMsg };
      } finally {
        setIsTesting(false);
      }
    },
    []
  );

  const removeApiKey = useCallback(() => {
    removeKeyFromStore();
    setApiKey(null);
    setIsRemembered(false);
    setTestError(null);
  }, []);

  return {
    apiKey,
    hasKey: Boolean(apiKey),
    maskedKey: apiKey ? maskKey(apiKey) : "",
    isRemembered,
    isTesting,
    testError,
    isInitialized,
    testAndSaveKey,
    removeApiKey,
    validateKeyFormat,
  };
}
