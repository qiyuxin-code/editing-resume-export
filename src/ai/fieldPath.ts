import type { ResumeData } from "../types";

/**
 * 字段路径工具:把编辑区控件上标注的 data-field-path(如 "works.<id>.html")
 * 映射到 ResumeData 的读写。AI 建议应用、右键上下文提取都走这里。
 *
 * 支持的路径形态:
 * - profile.name / profile.email / profile.phone / profile.city / profile.status
 * - profile.targetCity / profile.intention / profile.salaryMin / profile.salaryMax / profile.avatar
 * - profile.social.<key>.text / profile.social.<key>.url
 * - profile.extra.<key>
 * - skills.<index>.html
 * - works.<id>.<field> / edus.<id>.<field> / projects.<id>.<field>
 * - orgs.<id>.<field> / research.<id>.<field> / portfolio.<id>.<field>
 * - sections.<id>.html
 *
 * <field> ∈ title|role|department|city|start|end|html|school|major|degree|studyType|college
 */

export type ResumeCollection =
  | "profile"
  | "skills"
  | "works"
  | "edus"
  | "projects"
  | "orgs"
  | "research"
  | "portfolio"
  | "sections";

export interface ParsedPath {
  collection: ResumeCollection;
  /** profile 时为字段名;item 时为条目 id 或索引 */
  key?: string;
  /** item 字段名(profile/skills/sections 无) */
  field?: string;
}

const COLLECTIONS: ResumeCollection[] = [
  "profile",
  "skills",
  "works",
  "edus",
  "projects",
  "orgs",
  "research",
  "portfolio",
  "sections",
];

export function parsePath(path: string): ParsedPath | null {
  const parts = path.split(".");
  const collection = parts[0] as ResumeCollection;
  if (!COLLECTIONS.includes(collection)) return null;
  if (collection === "profile") {
    if (parts.length === 2) return { collection, key: parts[1] };
    if (parts.length === 4 && parts[1] === "social") return { collection, key: `social.${parts[2]}.${parts[3]}` };
    if (parts.length === 3 && parts[1] === "extra") return { collection, key: `extra.${parts[2]}` };
    return null;
  }
  if (parts.length === 3) return { collection, key: parts[1], field: parts[2] };
  if (parts.length === 2 && (collection === "skills" || collection === "sections")) {
    return { collection, key: parts[1] };
  }
  return null;
}

/** 读取路径当前值;路径不合法或字段不存在时返回 undefined */
export function getPathValue(data: ResumeData, path: string): string | undefined {
  const parsed = parsePath(path);
  if (!parsed) return undefined;
  const { collection, key, field } = parsed;

  if (collection === "profile") {
    const profile = data.profile as unknown as Record<string, unknown>;
    const k = key as string;
    if (k.startsWith("social.")) {
      const [, sk, sf] = k.split(".");
      const entry = profile.social?.[sk as keyof typeof profile.social];
      return entry ? String(entry[sf as "text" | "url"] ?? "") : undefined;
    }
    if (k.startsWith("extra.")) {
      const ek = k.slice("extra.".length);
      const v = profile.extra?.[ek as keyof typeof profile.extra];
      return v === undefined ? undefined : String(v);
    }
    const v = profile[k];
    return v === undefined ? undefined : String(v);
  }

  if (collection === "skills") {
    const block =
      data.skills.find((b) => b.id === key) ?? data.skills[Number(key)];
    return block ? block.html : undefined;
  }

  if (collection === "sections") {
    const section = (data.sections ?? []).find((s) => s.id === key);
    return section?.html;
  }

  const items = data[collection] as { id: string }[] | undefined;
  if (!items) return undefined;
  const item = items.find((i) => i.id === key);
  if (!item || !field) return undefined;
  const v = (item as unknown as Record<string, unknown>)[field];
  return v === undefined ? undefined : String(v);
}

/** 把新值写回路径;返回新 data(不可变),无法应用时返回原 data */
export function applyPathValue(data: ResumeData, path: string, value: string): ResumeData {
  const parsed = parsePath(path);
  if (!parsed) return data;
  const { collection, key, field } = parsed;

  if (collection === "profile") {
    const profile = data.profile;
    const k = key as string;
    if (k.startsWith("social.")) {
      const [, sk, sf] = k.split(".");
      return {
        ...data,
        profile: {
          ...profile,
          social: {
            ...profile.social,
            [sk]: { ...(profile.social[sk as keyof typeof profile.social] ?? {}), [sf]: value },
          },
        },
      };
    }
    if (k.startsWith("extra.")) {
      const ek = k.slice("extra.".length);
      return {
        ...data,
        profile: { ...profile, extra: { ...profile.extra, [ek]: value } },
      };
    }
    return { ...data, profile: { ...profile, [k]: value } };
  }

  if (collection === "skills") {
    const idx = data.skills.findIndex((b) => b.id === key);
    const at = idx >= 0 ? idx : Number(key);
    const next = [...data.skills];
    if (!next[at]) return data;
    next[at] = { ...next[at], html: value };
    return { ...data, skills: next };
  }

  if (collection === "sections") {
    return {
      ...data,
      sections: (data.sections ?? []).map((s) => (s.id === key ? { ...s, html: value } : s)),
    };
  }

  const items = data[collection] as { id: string }[] | undefined;
  if (!items || !field) return data;
  const index = items.findIndex((i) => i.id === key);
  if (index < 0) return data;
  const next = [...items];
  next[index] = { ...(next[index] as object), [field]: value } as (typeof next)[number];
  return { ...data, [collection]: next } as ResumeData;
}

/** 校验建议是否仍可应用:整段模式要求字段值等于 original;片段模式要求字段值包含 original */
export function canApplySuggestion(data: ResumeData, path: string, original: string): boolean {
  const current = getPathValue(data, path);
  return current === original || (current !== undefined && current.includes(original));
}

/**
 * 应用一条建议:
 * - 片段模式:字段值包含 original 时,把该片段替换为 suggested(只改选中的部分);
 * - 整段模式:字段值等于 original 时,整段替换。
 * 无法定位时返回 undefined。
 */
export function applySuggestionValue(
  data: ResumeData,
  path: string,
  original: string,
  suggested: string,
): ResumeData | undefined {
  const current = getPathValue(data, path);
  if (current === undefined) return undefined;
  if (current === original) {
    return applyPathValue(data, path, suggested);
  }
  const idx = current.indexOf(original);
  if (idx < 0) return undefined; // 片段不在当前值里,可能已被用户改动
  const next = current.slice(0, idx) + suggested + current.slice(idx + original.length);
  return applyPathValue(data, path, next);
}
