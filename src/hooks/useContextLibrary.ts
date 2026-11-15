"use client";

import { useCallback, useEffect, useState } from "react";
import { sourceStore, NewSource } from "@/lib/context/sourceStore";
import { loadProfileSource } from "@/lib/context/profileSource";
import { listAvailableSources } from "@/lib/context/resolve";
import { ContextSource } from "@/lib/context/schema";
import { CV_STORAGE_KEY } from "@/lib/cv/profileStore";

interface LibraryState {
  sources: ContextSource[];
  attachedIds: string[];
  shareProfile: boolean;
  profileAvailable: boolean;
}

function readState(conversationId: string | null): LibraryState {
  return {
    sources: listAvailableSources(),
    attachedIds: conversationId ? sourceStore.getAttached(conversationId) : [],
    shareProfile: sourceStore.getShareProfile(),
    profileAvailable: loadProfileSource() !== null,
  };
}

const EMPTY: LibraryState = { sources: [], attachedIds: [], shareProfile: false, profileAvailable: false };

/** Live view of the context library for one conversation. */
export function useContextLibrary(conversationId: string | null) {
  const [state, setState] = useState<LibraryState>(EMPTY);

  const refresh = useCallback(() => setState(readState(conversationId)), [conversationId]);

  useEffect(() => {
    refresh();
    const unsubscribe = sourceStore.subscribe(refresh);
    // The CV can change in another tab (CV page).
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === CV_STORAGE_KEY || e.key.startsWith("job_search_assistant_context")) refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const save = useCallback((input: NewSource): string | null => {
    const res = sourceStore.save(input);
    return res.ok ? null : res.error;
  }, []);

  const toggleAttach = useCallback(
    (id: string, attached: boolean) => {
      if (conversationId) sourceStore.setAttached(conversationId, id, attached);
    },
    [conversationId]
  );

  const remove = useCallback((id: string) => sourceStore.delete(id), []);
  const setShareProfile = useCallback((v: boolean) => sourceStore.setShareProfile(v), []);

  const attachedSources = state.attachedIds
    .map((id) => state.sources.find((s) => s.id === id))
    .filter((s): s is ContextSource => !!s);

  return { ...state, attachedSources, save, toggleAttach, remove, setShareProfile, refresh };
}
