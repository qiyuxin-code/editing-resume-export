import { parsePath, type ResumeCollection } from "../ai/fieldPath";

const COLLECTION_SECTION: Partial<Record<ResumeCollection, string>> = {
  profile: "profile",
  skills: "skills",
  works: "works",
  edus: "edus",
  projects: "projects",
  orgs: "orgs",
  research: "research",
  portfolio: "portfolio",
};

const ITEM_COLLECTIONS = new Set<ResumeCollection>([
  "works",
  "edus",
  "projects",
  "orgs",
  "research",
  "portfolio",
]);

/** 根据字段路径推断需要展开的模块 id 与条目 id */
export function expandTargetsForPath(path: string): { sectionId?: string; itemId?: string } {
  const parsed = parsePath(path);
  if (!parsed) return {};

  if (parsed.collection === "sections") {
    return { sectionId: parsed.key };
  }

  const sectionId = COLLECTION_SECTION[parsed.collection];
  if (!sectionId) return {};

  if (parsed.key && ITEM_COLLECTIONS.has(parsed.collection)) {
    return { sectionId, itemId: parsed.key };
  }

  return { sectionId };
}

/** 滚动编辑区到指定字段并短暂高亮 */
export function scrollEditorToField(path: string) {
  const pane = document.querySelector(".editor-pane");
  const el = document.querySelector<HTMLElement>(`.editor-pane [data-field-path="${CSS.escape(path)}"]`);
  if (!pane || !el) return;

  const paneRect = pane.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  const nextTop = pane.scrollTop + (elRect.top - paneRect.top) - paneRect.height / 2 + elRect.height / 2;
  pane.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });

  el.classList.remove("field-focus-flash");
  void el.offsetWidth;
  el.classList.add("field-focus-flash");
  window.setTimeout(() => el.classList.remove("field-focus-flash"), 1600);
}
