import type { BackendStatus, OptimizeRequest, OptimizeResponse, SaveVariantRequest } from "./types";

/**
 * AI 后端客户端。
 * 真实模式:POST /api/resume/optimize(经 Vite proxy 转发到本地 DSH 127.0.0.1:3080)。
 * Mock 模式:VITE_AI_MOCK=1 时使用内置假数据,便于前端先行开发 UI。
 */

const MOCK = import.meta.env.VITE_AI_MOCK === "1";

const PING_PATH = "/api/resume/ping";
const OPTIMIZE_PATH = "/api/resume/optimize";
const SAVE_VARIANT_PATH = "/api/resume/save-variant";

const PING_TIMEOUT_MS = 1500;
const OPTIMIZE_TIMEOUT_MS = 120_000;

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 30_000, externalSignal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(path, { ...init, signal: controller.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onAbort);
  }
}

export async function detectBackend(): Promise<BackendStatus> {
  if (MOCK) return { available: true };
  try {
    const res = await fetchJson<{ ok: boolean }>(PING_PATH, { method: "POST" }, PING_TIMEOUT_MS);
    return res.ok ? { available: true } : { available: false, reason: "后端未就绪" };
  } catch (err) {
    return {
      available: false,
      reason: err instanceof Error && err.name === "AbortError"
        ? "连接本地 AI 服务超时"
        : "未检测到本地 AI 服务",
    };
  }
}

export async function optimize(req: OptimizeRequest, signal?: AbortSignal): Promise<OptimizeResponse> {
  if (MOCK) return mockOptimize(req);
  return fetchJson<OptimizeResponse>(
    OPTIMIZE_PATH,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    },
    OPTIMIZE_TIMEOUT_MS,
    signal,
  );
}

/** 保存翻译后的本地版本文件(写入 src/data/localResume*.ts) */
export async function saveVariant(req: SaveVariantRequest): Promise<{ ok: boolean; error?: string }> {
  if (MOCK) return { ok: true };
  return fetchJson<{ ok: boolean; error?: string }>(
    SAVE_VARIANT_PATH,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    },
    30_000,
  );
}

/* ---------------- mock ---------------- */

function mockTranslateText(value: string): string {
  const plain = value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!plain) return value;
  if (/<[^>]+>/.test(value)) {
    return value
      .replace(/前端/g, "Frontend")
      .replace(/后端/g, "Backend")
      .replace(/全栈/g, "Full-Stack")
      .replace(/工程化/g, "Engineering")
      .replace(/协作/g, "Collaboration")
      .replace(/负责/g, "Led")
      .replace(/项目/g, "project")
      .replace(/工程师/g, "Engineer");
  }
  return `${plain} (EN)`;
}

function mockOptimize(req: OptimizeRequest): Promise<OptimizeResponse> {
  const { instruction, context, document } = req;
  const target = context?.fieldValue ?? "";
  const isAsk = /^(介绍|你是谁|能干什么|help|帮助)/.test(instruction.trim());

  if (isAsk) {
    return Promise.resolve({
      text: "我是简历助手,可以帮你优化简历文本。选中编辑区里的文字右键点「AI 优化」,或直接在下方输入指令(如「用 STAR 法则重写这段」「精简描述」「突出量化成果」),我会给出修改建议,你逐条确认后应用。",
    });
  }

  if (document?.length) {
    const isTranslate = /翻译|英文|English/i.test(instruction);
    const suggestions = document.map((field, index) => ({
      id: `mock-doc-${Date.now()}-${index}`,
      path: field.path,
      original: field.value,
      suggested: isTranslate ? mockTranslateText(field.value) : `${field.value}(optimized)`,
      reason: isTranslate ? "Mock: translated to English." : "Mock: optimized wording.",
    }));
    return new Promise((resolve) => setTimeout(() => resolve({ suggestions }), 900));
  }

  if (!target && !context?.selection) {
    return Promise.resolve({
      text: "当前没有关联的字段内容。你可以先在左侧选中一段文字右键唤醒,或告诉我你想优化哪个模块。",
    });
  }

  // 有选中片段:只优化片段(original = 选中文本)
  const selection = context?.selection;
  if (selection) {
    const suggested = `${selection}(按「${instruction || "优化"}」重写,表达更专业、更结果导向)`;
    const suggestions = [
      {
        id: `mock-sel-${Date.now()}`,
        path: context?.field?.path ?? "",
        original: selection,
        suggested,
        reason: `只优化选中的片段,突出成果表达,未改动其余内容。`,
      },
    ];
    return new Promise((resolve) => setTimeout(() => resolve({ suggestions }), 900));
  }

  const plain = target
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const isRichText = /<[^>]+>/.test(target);
  const lead = plain.slice(0, 20);

  // 无选中片段:整段重写为带量化的列表
  const suggested = isRichText
    ? `<ul>\n<li><strong>突出成果:</strong>${lead}…,使关键指标提升(如耗时 -30%、效率 +25%)。</li>\n<li><strong>职责与协作:</strong>负责核心模块设计与落地,与上下游紧密配合。</li>\n<li><strong>技术沉淀:</strong>沉淀可复用方案,减少同类需求重复开发。</li>\n</ul>`
    : `${plain}(${instruction || "优化"})`;

  const suggestions = [
    {
      id: `mock-1-${Date.now()}`,
      path: context?.field?.path ?? "",
      original: target,
      suggested,
      reason: `按「${instruction || "优化"}」的意图重写,突出可量化的成果表达。`,
    },
  ];
  return new Promise((resolve) => setTimeout(() => resolve({ suggestions }), 900));
}
