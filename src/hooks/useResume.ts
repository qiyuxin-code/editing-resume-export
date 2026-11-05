import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_RESUME,
  DEFAULT_VARIANT_ID,
  LOCAL_RESUME_LIST,
  resumeById,
} from "../data/defaultResume";
import { sectionsOf, type ResumeData } from "../types";

const VARIANT_KEY = "resume-editor-variant-v1";
const LEGACY_KEY = "resume-editor-data-v1";
const IMPORTED_KEY = "resume-editor-imported-v1";
type ImportedResume = { id: string; label: string; data: ResumeData };

function loadImported(): ImportedResume[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(IMPORTED_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ImportedResume => Boolean(item && typeof item.id === "string" && item.id.startsWith("imported-") && typeof item.label === "string" && item.data?.profile && Array.isArray(item.data.works) && Array.isArray(item.data.edus)));
  } catch { return []; }
}

function storageKey(variant: string) {
  return `resume-editor-data-v1-${variant}`;
}

function isKnownVariant(value: string | null): value is string {
  return Boolean(value && (value === DEFAULT_VARIANT_ID || LOCAL_RESUME_LIST.some((entry) => entry.id === value) || loadImported().some((entry) => entry.id === value)));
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
      locale: parsed.locale ?? fallback.locale,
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
  const imported = loadImported().find((item) => item.id === variant);
  if (imported) return imported.data;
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
  const imported = useRef(loadImported());
  const [importedList, setImportedList] = useState(() => imported.current.map(({ id, label }) => ({ id, label })));
  const [saveError, setSaveError] = useState<string | null>(null);
  const [variant, setVariant] = useState(loadVariant);
  const [data, setData] = useState<ResumeData>(() => loadData(loadVariant()));

  useEffect(() => {
    try {
      localStorage.setItem(VARIANT_KEY, variant);
      if (variant.startsWith("imported-")) {
        const next = imported.current.map((item) => item.id === variant ? { ...item, data } : item);
        localStorage.setItem(IMPORTED_KEY, JSON.stringify(next));
        imported.current = next;
      } else localStorage.setItem(storageKey(variant), JSON.stringify(data));
      setSaveError(null);
    } catch {
      setSaveError("本地保存失败，可能是存储空间不足。请勿关闭页面，先导出备份或释放空间。");
    }
  }, [data, variant]);

  const update = useCallback((patch: (prev: ResumeData) => ResumeData) => {
    setData(patch);
  }, []);

  const reset = useCallback(() => {
    setData(structuredClone(resumeById(variant) ?? DEFAULT_RESUME));
  }, [variant]);

  const switchVariant = useCallback((next: string) => {
    if (saveError) return;
    setVariant(next);
    setData(loadData(next));
  }, [saveError]);

  const importResume = useCallback((resume: ResumeData, filename: string) => {
    if (saveError) throw new Error("请先解决当前草稿的保存问题。");
    const id = `imported-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const label = filename.replace(/\.(?:pdf|docx)$/i, "").slice(0, 60) || "导入简历";
    const next = [...imported.current, { id, label, data: resume }];
    // Persist before switching so a quota failure never discards the current editor.
    localStorage.setItem(IMPORTED_KEY, JSON.stringify(next));
    imported.current = next;
    setImportedList(next.map(({ id: entryId, label: entryLabel }) => ({ id: entryId, label: entryLabel })));
    setVariant(id);
    setData(resume);
  }, [saveError]);

  const variants = useMemo(() => [...(LOCAL_RESUME_LIST.length ? LOCAL_RESUME_LIST : [{ id: DEFAULT_VARIANT_ID, label: "默认简历" }]), ...importedList], [importedList]);

  return useMemo(
    () => ({ data, variant, variants, update, reset, switchVariant, importResume, saveError }),
    [data, variant, variants, update, reset, switchVariant, importResume, saveError],
  );
}
