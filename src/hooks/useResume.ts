import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_RESUME,
  DEFAULT_VARIANT_ID,
  LOCAL_RESUME_LIST,
  resumeById,
} from "../data/defaultResume";
import { type ResumeData } from "../types";

const VARIANT_KEY = "resume-editor-variant-v1";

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

function loadData(variant: string): ResumeData {
  const fallback = resumeById(variant) ?? DEFAULT_RESUME;
  return structuredClone(fallback);
}

export function useResume() {
  const [variant, setVariant] = useState(loadVariant);
  const [data, setData] = useState<ResumeData>(() => loadData(loadVariant()));

  useEffect(() => {
    localStorage.setItem(VARIANT_KEY, variant);
  }, [variant]);

  const update = useCallback((patch: (prev: ResumeData) => ResumeData) => {
    setData(patch);
  }, []);

  const switchVariant = useCallback((next: string) => {
    setVariant(next);
    setData(loadData(next));
  }, []);

  return useMemo(
    () => ({ data, variant, variants: LOCAL_RESUME_LIST, update, switchVariant }),
    [data, variant, update, switchVariant],
  );
}
