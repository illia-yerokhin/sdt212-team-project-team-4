"use client";

import { useState, useEffect, useCallback } from "react";
import { getKey, saveKey, removeKey as removeKeyFromStore, isKeyRemembered, maskKey } from "@/lib/keyStore";
import { validateKeyFormat } from "@/lib/provider";
import { ChatError } from "@/lib/types";

export function useApiKey() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isRemembered, setIsRemembered] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testError, setTestError] = useState<ChatError | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const key = getKey();
    setApiKey(key);
    setIsRemembered(isKeyRemembered());
    setIsInitialized(true);
  }, []);

  const testAndSaveKey = useCallback(
    async (rawKey: string, remember: boolean): Promise<{ success: boolean; error?: string }> => {
      const cleanKey = rawKey.trim();
      if (!cleanKey) {
        return { success: false, error: "Please enter an API key." };
      }

      setIsTesting(true);
      setTestError(null);

      try {
        const res = await fetch("/api/key-check", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cleanKey}`,
          },
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          const errMsg = data.message || "Failed to validate API key with OpenRouter.";
          setTestError({
            kind: data.kind || "invalid_key",
            message: errMsg,
            isKeyError: true,
          });
          return { success: false, error: errMsg };
        }

        // Key is valid! Save it
        saveKey(cleanKey, remember);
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
