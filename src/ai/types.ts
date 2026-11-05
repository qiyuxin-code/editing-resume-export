/** AI 改简历功能的数据契约 */
import type { ResumeData } from "../types";

/** 编辑区里一个可被 AI 优化的字段定位(标注在控件上的 data-field-path) */
export interface FieldRef {
  /** 形如 "profile.name" / "works.<id>.html" / "skills.0.html" / "sections.<id>.html" */
  path: string;
  /** 人类可读的字段名,如 "工作经历 · 某公司 · 工作描述" */
  label: string;
}

/** 右键唤醒时带过去的上下文 */
export interface SelectionContext {
  field?: FieldRef;
  /** 字段当前完整值 */
  fieldValue?: string;
  /** 用户在字段里选中的文本片段(可能为空) */
  selection?: string;
  /** 预设指令(如"翻译成英文""检查错别字"),打开面板时自动发送 */
  preset?: string;
}

/** 整份简历的一个文本字段(用于整文档翻译/纠错) */
export interface DocumentField {
  path: string;
  label: string;
  value: string;
}

/** 一条 AI 修改建议 */
export interface AISuggestion {
  id: string;
  /** 要写回的字段路径 */
  path: string;
  /** 原始值(整字段) */
  original: string;
  /** 建议值(整字段) */
  suggested: string;
  /** 修改理由 */
  reason: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  kind: "text" | "suggestions";
  text?: string;
  suggestions?: AISuggestion[];
  /** 该轮对话关联的右键上下文(用户消息上携带) */
  context?: SelectionContext;
  /** 整文档模式(翻译/纠错)的建议:用左右 PDF 对比渲染 */
  documentMode?: boolean;
  createdAt: number;
}

/** 一次 optimize 请求 */
export interface OptimizeRequest {
  /** 对话历史(不含本条),用于多轮 */
  history: { role: "user" | "assistant"; text: string }[];
  /** 用户本次指令 */
  instruction: string;
  /** 右键上下文(可能为空,浮窗对话时无) */
  context?: SelectionContext;
  /** 整份简历的文本字段(整文档翻译/纠错时提供) */
  document?: DocumentField[];
  /** AI 设置(API key + 模型) */
  settings?: { apiKey: string; model: string };
}

/** 保存翻译后的本地版本文件的请求 */
export interface SaveVariantRequest {
  /** 版本 id,如 localResumeEn */
  id: string;
  /** 顶栏按钮文案,如 "英文版" */
  label: string;
  /** 完整简历数据 */
  data: ResumeData;
}

export interface OptimizeResponse {
  /** 纯文本回复(无修改建议时) */
  text?: string;
  /** 修改建议列表 */
  suggestions?: AISuggestion[];
}

/** 后端能力探测结果 */
export interface BackendStatus {
  available: boolean;
  /** 后端不可用时给用户看的提示 */
  reason?: string;
}

/** 整文档翻译并自动应用的结果 */
export interface TranslateApplyResult {
  ok: boolean;
  data?: ResumeData;
  appliedCount?: number;
  failedCount?: number;
  error?: string;
}

export const TRANSLATE_INSTRUCTION =
  "把整份简历翻译成英文,保持简历语气专业简洁。保留 HTML 标签结构,专有名词和技术栈保持业界通用英文写法。";
