import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_RESUME,
  DEFAULT_VARIANT_ID,
  LOCAL_RESUME_LIST,
  resumeById,
} from "../data/defaultResume";
import { sectionsOf, type ResumeData } from "../types";

const VARIANT_KEY = "resume-editor-variant-v1";
const LEGACY_KEY = "resume-editor-data-v1";

function storageKey(variant: string) {
  return `resume-editor-data-v1-${variant}`;
}

function isKnownVariant(value: string | null): value is string {
  return Boolean(value && LOCAL_RESUME_LIST.some((entry) => entry.id === value));
}

function loadVariant(): string {
  try {
    const stored = localStorage.getItem(VARIANT_KEY);
    if (isKnownVariant(stored)) return stored;
  } catch {
    /* ignore */
  }
  return DEFAULT_VARIANT_ID;
}

function parseResume(raw: string | null, fallback: ResumeData): ResumeData {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as ResumeData;
    return {
      ...fallback,
      ...parsed,
      profile: {
        ...fallback.profile,
        ...parsed.profile,
        social: { ...fallback.profile.social, ...parsed.profile?.social },
        extra: { ...fallback.profile.extra, ...parsed.profile?.extra },
      },
      sections: parsed.sections?.length ? parsed.sections : sectionsOf(fallback),
    };
  } catch {
    return fallback;
  }
}

function loadData(variant: string): ResumeData {
  const fallback = resumeById(variant) ?? DEFAULT_RESUME;
  try {
    const raw = localStorage.getItem(storageKey(variant));
    if (raw) return parseResume(raw, fallback);
    if (variant === "localResume") return parseResume(localStorage.getItem(LEGACY_KEY), fallback);
  } catch {
    /* ignore */
  }
  return structuredClone(fallback);
}

export function useResume() {
  const [variant, setVariant] = useState(loadVariant);
  const [data, setData] = useState<ResumeData>(() => loadData(loadVariant()));

  useEffect(() => {
    try {
      localStorage.setItem(VARIANT_KEY, variant);
      localStorage.setItem(storageKey(variant), JSON.stringify(data));
    } catch {
      /* quota / private mode */
    }
  }, [data, variant]);

  const update = useCallback((patch: (prev: ResumeData) => ResumeData) => {
    setData(patch);
  }, []);

  const reset = useCallback(() => {
    setData(structuredClone(resumeById(variant) ?? DEFAULT_RESUME));
  }, [variant]);

  const switchVariant = useCallback((next: string) => {
    setVariant(next);
    setData(loadData(next));
  }, []);

  return useMemo(
    () => ({ data, variant, variants: LOCAL_RESUME_LIST, update, reset, switchVariant }),
    [data, variant, update, reset, switchVariant],
  );
}
