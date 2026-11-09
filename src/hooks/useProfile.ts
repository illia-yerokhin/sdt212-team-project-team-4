"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Profile, CvSection, CvEntry, PrivacyField, PrivacyUpdate, SectionType } from "@/lib/cv/schema";
import {
  createDefaultProfile,
  createSection,
  createDefaultEntry,
  createField,
  generateId,
} from "@/lib/cv/defaults";
import { profileStore } from "@/lib/cv/profileStore";

export function useProfile() {
  const [profile, setProfile] = useState<Profile>(createDefaultProfile());
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCorrupted, setIsCorrupted] = useState(false);
  const [isSaved, setIsSaved] = useState(true);

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load profile from storage on mount
  useEffect(() => {
    const { profile: loadedProfile, isCorrupted: corrupted } = profileStore.load();
    if (corrupted) {
      setIsCorrupted(true);
    } else if (loadedProfile) {
      setProfile(loadedProfile);
    } else {
      const defaultProf = createDefaultProfile();
      setProfile(defaultProf);
      profileStore.save(defaultProf);
    }
    setIsLoaded(true);
  }, []);

  // Autosave when profile changes (debounced)
  const scheduleAutosave = useCallback((updated: Profile) => {
    setIsSaved(false);
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      profileStore.save(updated);
      setIsSaved(true);
    }, 400);
  }, []);

  const mutate = useCallback(
    (updater: (prev: Profile) => Profile) => {
      setProfile((prev) => {
        const next = updater(prev);
        const updatedProfile = { ...next, updatedAt: Date.now() };
        scheduleAutosave(updatedProfile);
        return updatedProfile;
      });
    },
    [scheduleAutosave]
  );

  // Personal Info mutators
  const updatePersonalInfo = useCallback(
    (field: keyof Omit<Profile["personalInfo"], "links">, value?: string, isPrivate?: PrivacyUpdate) => {
      mutate((prev) => {
        const currentField = prev.personalInfo[field] as PrivacyField;
        return {
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            [field]: {
              ...currentField,
              value: value !== undefined ? value : currentField.value,
              isPrivate:
                typeof isPrivate === "function"
                  ? isPrivate(currentField.isPrivate)
                  : isPrivate ?? currentField.isPrivate,
            },
          },
        };
      });
    },
    [mutate]
  );

  const addLink = useCallback(
    (value = "", isPrivate = false) => {
      mutate((prev) => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          links: [...prev.personalInfo.links, createField(value, isPrivate)],
        },
      }));
    },
    [mutate]
  );

  const updateLink = useCallback(
    (index: number, value?: string, isPrivate?: PrivacyUpdate) => {
      mutate((prev) => {
        const links = [...prev.personalInfo.links];
        if (!links[index]) return prev;
        links[index] = {
          ...links[index],
          value: value !== undefined ? value : links[index].value,
          isPrivate:
            typeof isPrivate === "function"
              ? isPrivate(links[index].isPrivate)
              : isPrivate ?? links[index].isPrivate,
        };
        return {
          ...prev,
          personalInfo: {
            ...prev.personalInfo,
            links,
          },
        };
      });
    },
    [mutate]
  );

  const removeLink = useCallback(
    (index: number) => {
      mutate((prev) => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          links: prev.personalInfo.links.filter((_, i) => i !== index),
        },
      }));
    },
    [mutate]
  );

  // Section mutators
  const addSection = useCallback(
    (type: SectionType, customTitle?: string) => {
      mutate((prev) => ({
        ...prev,
        sections: [...prev.sections, createSection(type, customTitle)],
      }));
    },
    [mutate]
  );

  const removeSection = useCallback(
    (sectionId: string) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.filter((s) => s.id !== sectionId),
      }));
    },
    [mutate]
  );

  const renameSection = useCallback(
    (sectionId: string, newTitle: string) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, title: newTitle } : s)),
      }));
    },
    [mutate]
  );

  const toggleSectionPrivacy = useCallback(
    (sectionId: string) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, isPrivate: !s.isPrivate } : s)),
      }));
    },
    [mutate]
  );

  const reorderSection = useCallback(
    (sectionId: string, direction: "up" | "down") => {
      mutate((prev) => {
        const index = prev.sections.findIndex((s) => s.id === sectionId);
        if (index === -1) return prev;
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= prev.sections.length) return prev;

        const updated = [...prev.sections];
        const [moved] = updated.splice(index, 1);
        updated.splice(targetIndex, 0, moved);
        return { ...prev, sections: updated };
      });
    },
    [mutate]
  );

  // Entry mutators
  const addEntry = useCallback(
    (sectionId: string) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId ? { ...s, entries: [...s.entries, createDefaultEntry()] } : s
        ),
      }));
    },
    [mutate]
  );

  const updateEntryField = useCallback(
    (
      sectionId: string,
      entryId: string,
      fieldName: keyof Omit<CvEntry, "id">,
      value?: string,
      isPrivate?: PrivacyUpdate
    ) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== sectionId) return s;
          return {
            ...s,
            entries: s.entries.map((e) => {
              if (e.id !== entryId) return e;
              const currentField = e[fieldName] || createField("", false);
              return {
                ...e,
                [fieldName]: {
                  ...currentField,
                  value: value !== undefined ? value : currentField.value,
                  isPrivate:
                    typeof isPrivate === "function"
                      ? isPrivate(currentField.isPrivate)
                      : isPrivate ?? currentField.isPrivate,
                },
              };
            }),
          };
        }),
      }));
    },
    [mutate]
  );

  const removeEntry = useCallback(
    (sectionId: string, entryId: string) => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId ? { ...s, entries: s.entries.filter((e) => e.id !== entryId) } : s
        ),
      }));
    },
    [mutate]
  );

  const reorderEntry = useCallback(
    (sectionId: string, entryId: string, direction: "up" | "down") => {
      mutate((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => {
          if (s.id !== sectionId) return s;
          const index = s.entries.findIndex((e) => e.id === entryId);
          if (index === -1) return s;
          const targetIndex = direction === "up" ? index - 1 : index + 1;
          if (targetIndex < 0 || targetIndex >= s.entries.length) return s;

          const updatedEntries = [...s.entries];
          const [moved] = updatedEntries.splice(index, 1);
          updatedEntries.splice(targetIndex, 0, moved);
          return { ...s, entries: updatedEntries };
        }),
      }));
    },
    [mutate]
  );

  const replaceProfile = useCallback(
    (newProfile: Profile) => {
      setProfile(newProfile);
      setIsCorrupted(false);
      scheduleAutosave(newProfile);
    },
    [scheduleAutosave]
  );

  const resetProfile = useCallback(() => {
    profileStore.delete();
    const cleanDefault = createDefaultProfile();
    setProfile(cleanDefault);
    setIsCorrupted(false);
    profileStore.save(cleanDefault);
  }, []);

  const isFullNameValid = profile.personalInfo.fullName.value.trim().length > 0;

  return {
    profile,
    isLoaded,
    isCorrupted,
    isSaved,
    isFullNameValid,
    updatePersonalInfo,
    addLink,
    updateLink,
    removeLink,
    addSection,
    removeSection,
    renameSection,
    toggleSectionPrivacy,
    reorderSection,
    addEntry,
    updateEntryField,
    removeEntry,
    reorderEntry,
    replaceProfile,
    resetProfile,
  };
}
