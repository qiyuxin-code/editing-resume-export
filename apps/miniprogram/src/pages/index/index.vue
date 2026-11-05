<script setup lang="ts">
import { computed, ref } from "vue";
import { onHide } from "@dcloudio/uni-app";
import { MODULE_CATALOG, sectionsOf, emptyEdu, emptyWork, emptyPortfolio, uid, type ResumeSection, type ResumeData } from "../../../../../src/types";
import { blankResume, htmlToText, textToHtml, parseResumeText, type ResumeImportResult } from "../../../../../src/lib/importResume";
import { drafts, activeId, error as storageError, saved, persist, addDraft } from "../../store";
import { chooseAndImport } from "../../importFile";

type Item = { id: string; html?: string; title?: string; school?: string; [key: string]: unknown };
const view = ref<"home" | "module" | "import">("home");
const sectionId = ref("profile");
const showCatalog = ref(false);
const importing = ref(false);
const importError = ref("");
const result = ref<ResumeImportResult | null>(null);
const rawText = ref("");
const draft = computed(() => drafts.value.find((entry) => entry.id === activeId.value)!);
const data = computed(() => draft.value.data);
const sections = computed(() => sectionsOf(data.value));
const section = computed(() => sections.value.find((entry) => entry.id === sectionId.value));
const listKinds = ["works", "edus", "projects", "orgs", "research", "skills", "portfolio"];
const items = computed(() => {
  const kind = section.value?.kind;
  if (!kind || !listKinds.includes(kind)) return [];
  return (data.value[kind as keyof ResumeData] || []) as Item[];
});
const profileFields = [ ["name", "姓名"], ["phone", "电话"], ["email", "邮箱"], ["city", "所在城市"], ["status", "求职状态"], ["intention", "求职意向"], ["targetCity", "意向城市"], ["salaryMin", "期望薪资下限"], ["salaryMax", "期望薪资上限"] ];
const itemFields = computed(() => {
  if (section.value?.kind === "skills") return [];
  if (section.value?.kind === "portfolio") return [["title", "作品名称"], ["url", "作品链接"]];
  if (section.value?.kind === "edus") return [["school", "学校"], ["major", "专业"], ["degree", "学历"], ["studyType", "学习形式"], ["college", "学院"], ["city", "城市"], ["start", "开始时间（YYYY-MM）"], ["end", "结束时间（YYYY-MM／至今）"]];
  return [["title", section.value?.kind === "projects" ? "项目名称" : "公司／组织名称"], ["role", "职位／角色"], ["department", "部门"], ["city", "城市"], ["start", "开始时间（YYYY-MM）"], ["end", "结束时间（YYYY-MM／至今）"]];
});
function changeProfile(key: string, value: string) { Object.assign(data.value.profile, { [key]: value }); }
function profileValue(key: string) { return String(data.value.profile[key as keyof ResumeData["profile"]] || ""); }
function importedProfileValue(key: string) { return String(result.value?.data.profile[key as keyof ResumeData["profile"]] || ""); }
function eventValue(event: unknown): string { return String((event as { detail: { value: string } }).detail.value); }
function touch() { draft.value.updatedAt = Date.now(); }
function openModule(id: string) { sectionId.value = id; view.value = "module"; }
function moveModule(index: number, direction: number) {
  const list = [...sections.value], target = index + direction;
  if (index === 0 || target < 1 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]]; data.value.sections = list; touch();
}
function removeModule(id: string) {
  uni.showModal({ title: "移除模块", content: "仅隐藏这个模块，内容会保留，可从模块目录重新添加。", success: ({ confirm }) => {
    if (confirm) {
      const removed = sections.value.find((entry) => entry.id === id);
      if (removed) data.value.hiddenSections = [...(data.value.hiddenSections || []).filter((entry) => entry.id !== id), removed];
      data.value.sections = sections.value.filter((entry) => entry.id !== id); touch();
    }
  } });
}
function addModule(kind: ResumeSection["kind"], title: string) {
  if (sections.value.some((entry) => entry.kind === kind)) return;
  const hidden = data.value.hiddenSections?.find((entry) => entry.kind === kind);
  if (hidden) { restoreModule(hidden.id); return; }
  data.value.sections = [...sections.value, { id: kind, kind, title, ...(kind === "summary" ? { html: "" } : {}) }]; touch();
}
function restoreModule(id: string) {
  const entry = data.value.hiddenSections?.find((section) => section.id === id);
  if (!entry) return;
  data.value.sections = [...sections.value, entry];
  data.value.hiddenSections = data.value.hiddenSections?.filter((section) => section.id !== id); touch();
}
function addCustom() { data.value.sections = [...sections.value, { id: uid(), kind: "custom", title: "自定义模块", html: "" }]; touch(); }
function addItem() {
  const kind = section.value?.kind;
  if (!kind) return;
  const item = kind === "edus" ? { ...emptyEdu(), degree: "", studyType: "" } : kind === "portfolio" ? emptyPortfolio() : kind === "skills" ? { id: uid(), html: "" } : emptyWork();
  Object.assign(data.value, { [kind]: [...items.value, item] }); touch();
}
function deleteItem(id: string) {
  uni.showModal({ title: "删除这段经历？", content: "删除后无法恢复，请确认。", success: ({ confirm }) => { if (confirm && section.value) { Object.assign(data.value, { [section.value.kind]: items.value.filter((entry) => entry.id !== id) }); touch(); } } });
}
async function importFile() {
  const consent = await new Promise<boolean>((resolve) => uni.showModal({ title: "导入简历", content: "支持文字型 PDF、DOCX，最多 10 MB／30 页。文件上传至解析服务，处理后不保存原文件。扫描件暂不支持。", confirmText: "选择文件", success: ({ confirm }) => resolve(Boolean(confirm)), fail: () => resolve(false) }));
  if (!consent) return;
  importing.value = true; importError.value = "";
  try { result.value = await chooseAndImport(); rawText.value = result.value.rawText; view.value = "import"; }
  catch (error) { importError.value = error instanceof Error ? error.message : "导入失败，请重试。"; }
  finally { importing.value = false; }
}
function reparse() {
  if (!result.value || !rawText.value.trim()) { importError.value = "原文不能为空。"; return; }
  const scanWarnings = result.value.warnings.filter((warning) => warning.includes("扫描页"));
  result.value = parseResumeText(rawText.value, result.value.filename); result.value.warnings.push(...scanWarnings); importError.value = "";
}
function confirmImport() {
  if (!result.value) return;
  if (rawText.value !== result.value.rawText) { importError.value = "原文已修改，请先重新解析。"; return; }
  if (addDraft(result.value.data, result.value.filename)) { result.value = null; view.value = "home"; importError.value = ""; }
}
function newDraft() { addDraft(blankResume(), `新简历 ${drafts.value.length + 1}`); }
function back() { if (view.value === "import") result.value = null; view.value = "home"; importError.value = ""; }
onHide(persist);
</script>

<template>
  <view class="page">
    <view v-if="storageError" class="notice danger">{{ storageError }}<button class="small" @click="persist">重试保存</button></view>
    <view v-if="view === 'home'">
      <text class="title">简历轻编辑</text>
      <text class="muted">随时补充经历，草稿只保存在当前设备。</text>
      <view class="actions" style="margin-bottom: 16px"><button class="primary" :disabled="importing" @click="importFile">{{ importing ? '正在解析…' : '导入 PDF / DOCX' }}</button><button @click="newDraft">新建简历</button></view>
      <view v-if="importError" class="error">{{ importError }}</view>
      <view class="card">
        <picker :range="drafts.map(entry => entry.title)" :value="drafts.findIndex(entry => entry.id === activeId)" @change="activeId = drafts[Number($event.detail.value)].id">
          <view class="row"><text>{{ draft.title }}</text><text class="muted">切换简历 ▾</text></view>
        </picker>
        <text class="label">简历名称</text><input v-model="draft.title" maxlength="60" @input="touch" />
        <text class="muted">{{ saved }} · {{ data.profile.name || '尚未填写姓名' }}</text>
      </view>
      <view class="row" style="margin: 16px 0"><text>简历模块</text><button class="small" @click="showCatalog = !showCatalog">{{ showCatalog ? '收起目录' : '添加模块' }}</button></view>
      <view v-if="showCatalog" class="card">
        <view v-for="entry in MODULE_CATALOG.filter(entry => !entry.required)" :key="entry.kind" class="row" style="margin-bottom: 8px"><text>{{ entry.title }}</text><button class="small" :disabled="sections.some(section => section.kind === entry.kind)" @click="addModule(entry.kind, entry.title)">{{ sections.some(section => section.kind === entry.kind) ? '已添加' : '添加' }}</button></view>
        <button class="small" @click="addCustom">添加自定义模块</button>
        <view v-if="data.hiddenSections?.length" style="margin-top: 12px"><text class="muted">已移除模块</text><view v-for="entry in data.hiddenSections" :key="entry.id" class="row" style="margin-top: 8px"><text>{{ entry.title }}</text><button class="small" @click="restoreModule(entry.id)">恢复</button></view></view>
      </view>
      <view v-for="(entry, index) in sections" :key="entry.id" class="card">
        <view class="row"><text>{{ entry.title || '未命名模块' }}</text><button class="small primary" @click="openModule(entry.id)">编辑</button></view>
        <view v-if="entry.kind !== 'profile'" class="actions"><button class="small" :disabled="index <= 1" @click="moveModule(index, -1)">上移</button><button class="small" :disabled="index === sections.length - 1" @click="moveModule(index, 1)">下移</button><button class="small danger" @click="removeModule(entry.id)">移除</button></view>
      </view>
    </view>

    <view v-else-if="view === 'module' && section">
      <button class="small" style="margin-bottom: 16px" @click="back">‹ 返回模块列表</button>
      <text class="title">{{ section.title || '编辑模块' }}</text>
      <view class="card"><text class="label">模块名称</text><input v-model="section.title" maxlength="40" @input="touch" /><text class="muted">修改名称不会改变模块类型。</text></view>
      <view v-if="section.kind === 'profile'" class="card">
        <view v-for="field in profileFields" :key="field[0]"><text class="label">{{ field[1] }}</text><input :value="profileValue(field[0])" maxlength="120" @input="changeProfile(field[0], eventValue($event)); touch()" /></view>
      </view>
      <view v-else-if="listKinds.includes(section.kind)">
        <view v-for="(item, index) in items" :key="item.id" class="card">
          <view class="row"><text>第 {{ index + 1 }} 段</text><button class="small danger" @click="deleteItem(item.id)">删除</button></view>
          <view v-for="field in itemFields" :key="field[0]"><text class="label">{{ field[1] }}</text><input :value="String(item[field[0]] || '')" maxlength="200" @input="item[field[0]] = eventValue($event); touch()" /></view>
          <view v-if="section.kind !== 'portfolio'"><text class="label">内容（每行一个要点）</text><textarea :value="htmlToText(item.html || '')" :maxlength="-1" auto-height @input="item.html = textToHtml(eventValue($event)); touch()" /></view>
        </view>
        <button class="primary" @click="addItem">添加{{ section.kind === 'skills' ? '技能' : section.kind === 'portfolio' ? '作品' : '一段经历' }}</button>
      </view>
      <view v-else class="card"><text class="label">模块内容</text><textarea :value="htmlToText(section.html || '')" :maxlength="-1" auto-height @input="section.html = textToHtml(eventValue($event)); touch()" /></view>
      <text class="muted">{{ saved }}。输入会自动保存。</text>
    </view>

    <view v-else-if="view === 'import' && result">
      <button class="small" style="margin-bottom: 16px" @click="back">取消导入</button>
      <text class="title">核对导入结果</text>
      <view class="notice"><view v-for="(warning, index) in result.warnings" :key="index">{{ warning }}</view></view>
      <view class="card"><text class="muted">{{ result.filename }}</text>
        <view v-for="field in profileFields.slice(0, 3)" :key="field[0]"><text class="label">{{ field[1] }}</text><input :value="importedProfileValue(field[0])" maxlength="120" @input="Object.assign(result.data.profile, { [field[0]]: eventValue($event) })" /></view>
        <text class="muted">工作 {{ result.data.works.length }} 段 · 教育 {{ result.data.edus.length }} 段 · 项目 {{ result.data.projects.length }} 段</text>
      </view>
      <view class="card"><text>模块名称</text><view v-for="entry in result.data.sections" :key="entry.id"><input v-model="entry.title" maxlength="40" style="margin-top: 10px" /></view></view>
      <view class="card"><text class="label">提取原文，可修正标题后重新解析</text><textarea v-model="rawText" :maxlength="-1" style="height: 300px" /><button style="margin-top: 12px" @click="reparse">重新解析</button></view>
      <view v-if="importError" class="error">{{ importError }}</view>
      <button class="primary" @click="confirmImport">核对完成，保存为新简历</button>
      <text class="muted">原简历保留，保存后可继续编辑所有经历。</text>
    </view>
  </view>
</template>
