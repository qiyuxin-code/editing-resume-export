import { ref, watch } from "vue";
import { blankResume } from "../../../src/lib/importResume";
import type { ResumeData } from "../../../src/types";

export interface Draft { id: string; title: string; data: ResumeData; updatedAt: number }
const KEY = "resume-light-drafts-v1";
export const error = ref("");
export const saved = ref("");
function load(): Draft[] {
  try {
    const value = uni.getStorageSync(KEY);
    if (value && Array.isArray(value.drafts) && value.drafts.length) return value.drafts.filter((draft: Draft) => draft.data?.profile && Array.isArray(draft.data.works));
  } catch { error.value = "草稿读取失败，请检查本地存储。"; }
  return [];
}
export const drafts = ref<Draft[]>(load());
if (!drafts.value.length) drafts.value.push({ id: "first", title: "我的简历", data: blankResume(), updatedAt: Date.now() });
function loadActiveId() {
  try { const value = uni.getStorageSync(KEY); if (drafts.value.some((draft) => draft.id === value?.activeId)) return value.activeId as string; } catch { /* fallback */ }
  return drafts.value[0].id;
}
export const activeId = ref(loadActiveId());

export function persist() {
  try {
    uni.setStorageSync(KEY, { drafts: JSON.parse(JSON.stringify(drafts.value)), activeId: activeId.value });
    saved.value = "已保存到本机"; error.value = "";
    return true;
  } catch { saved.value = "未保存"; error.value = "本地保存失败，可能是存储空间不足。请勿关闭页面，释放空间后重试。"; return false; }
}
watch(drafts, persist, { deep: true, flush: "sync" });
watch(activeId, persist, { flush: "sync" });
persist();

export function addDraft(data: ResumeData, title: string): boolean {
  const id = `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const next = [...drafts.value, { id, title: title.replace(/\.(pdf|docx)$/i, "").slice(0, 60) || "导入简历", data, updatedAt: Date.now() }];
  try {
    uni.setStorageSync(KEY, { drafts: JSON.parse(JSON.stringify(next)), activeId: id });
    drafts.value = next; activeId.value = id;
    return true;
  } catch { error.value = "保存新草稿失败，原简历未被替换。请检查存储空间。"; return false; }
}
