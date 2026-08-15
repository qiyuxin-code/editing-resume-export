import { useCallback, useRef, useState } from "react";
import type { ResumeData } from "../types";
import { detectBackend, optimize, saveVariant } from "../ai/client";
import { applySuggestionValue, canApplySuggestion } from "../ai/fieldPath";
import { loadSettings, type AISettings } from "../ai/settings";
import type {
  AISuggestion,
  BackendStatus,
  ChatMessage,
  DocumentField,
  SelectionContext,
} from "../ai/types";

let seq = 0;
function msgId() {
  seq += 1;
  return `msg-${Date.now().toString(36)}-${seq}`;
}

function formatSuggestionsForHistory(m: ChatMessage): string {
  const intro = m.text?.trim() && !/^已给出 \d+ 条修改建议/.test(m.text) ? `${m.text.trim()}\n\n` : "";
  const body = (m.suggestions ?? [])
    .map((s, i) => {
      const head = s.path ? `[${s.path}]` : `[建议 ${i + 1}]`;
      return `${head}\n原文:\n${s.original}\n建议:\n${s.suggested}${s.reason ? `\n理由: ${s.reason}` : ""}`;
    })
    .join("\n\n---\n\n");
  return `${intro}修改建议:\n\n${body}`;
}

function formatUserForHistory(m: ChatMessage): string {
  let text = m.text?.trim() ?? "";
  if (m.context?.selection) {
    text += `\n\n[关联选中文本]\n${m.context.selection}`;
  } else if (m.context?.fieldValue && m.context.field) {
    text += `\n\n[关联字段: ${m.context.field.label} · ${m.context.field.path}]\n${m.context.fieldValue}`;
  }
  return text;
}

function buildHistory(messages: ChatMessage[]) {
  return messages.flatMap((m) => {
    if (m.role === "assistant" && m.kind === "suggestions" && m.suggestions?.length) {
      return [{ role: "assistant" as const, text: formatSuggestionsForHistory(m) }];
    }
    if (m.role === "user" && m.text?.trim()) {
      return [{ role: "user" as const, text: formatUserForHistory(m) }];
    }
    if (m.text?.trim()) return [{ role: m.role, text: m.text.trim() }];
    return [];
  });
}

/** 跟进对话时,从上一轮消息恢复字段/选区上下文 */
function resolveContext(messages: ChatMessage[], explicit?: SelectionContext): SelectionContext | undefined {
  if (explicit?.field || explicit?.fieldValue || explicit?.selection) return explicit;

  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "user" && m.context && (m.context.fieldValue || m.context.selection)) {
      return m.context;
    }
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "assistant" && m.suggestions?.length) {
      const s = m.suggestions[0];
      return {
        field: { path: s.path, label: s.path },
        fieldValue: s.original,
      };
    }
  }
  return undefined;
}

/** 整文档优化后的跟进:带上轮涉及字段 */
function resolveDocumentFields(messages: ChatMessage[]): DocumentField[] | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "assistant" && m.documentMode && m.suggestions?.length) {
      return m.suggestions.map((s) => ({
        path: s.path,
        label: s.path,
        value: s.original,
      }));
    }
  }
  return undefined;
}

export interface UseAIChatOptions {
  data: ResumeData;
  onChange: (patch: (prev: ResumeData) => ResumeData) => void;
}

export function useAIChat({ data, onChange }: UseAIChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backend, setBackend] = useState<BackendStatus | null>(null);
  const [applied, setApplied] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<AISettings | null>(() => loadSettings());
  const checkedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;

  /** 首次打开面板时探测后端(只探测一次) */
  const ensureBackend = useCallback(async () => {
    if (checkedRef.current) return backend;
    checkedRef.current = true;
    const status = await detectBackend();
    setBackend(status);
    return status;
  }, [backend]);

  const pushAssistant = useCallback((res: { text?: string; suggestions?: AISuggestion[] }, documentMode?: boolean) => {
    setMessages((prev) => [
      ...prev,
      {
        id: msgId(),
        role: "assistant",
        kind: res.suggestions?.length ? "suggestions" : "text",
        text: res.suggestions?.length
          ? (res.text?.trim() || `已给出 ${res.suggestions.length} 条修改建议。`)
          : res.text,
        suggestions: res.suggestions,
        documentMode,
        createdAt: Date.now(),
      },
    ]);
  }, []);

  const send = useCallback(
    async (instruction: string, context?: SelectionContext) => {
      const trimmed = instruction.trim();
      if (!trimmed || sending) return;

      const userMsg: ChatMessage = {
        id: msgId(),
        role: "user",
        kind: "text",
        text: trimmed,
        context,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);
      setError(null);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const prior = messagesRef.current;
        const history = buildHistory(prior);
        const ctx = resolveContext(prior, context);
        const document = resolveDocumentFields(prior);
        const res = await optimize(
          { history, instruction: trimmed, context: ctx, document, settings: settings ?? undefined },
          controller.signal,
        );
        pushAssistant(res, Boolean(document?.length));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // 用户主动中断:不展示错误
        } else {
          setError(err instanceof Error ? err.message : "请求失败,请稍后再试");
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setSending(false);
      }
    },
    [sending, settings, pushAssistant],
  );

  /** 整文档处理(翻译/优化):document 字段数组 + 指令 */
  const sendDocument = useCallback(
    async (instruction: string, document: DocumentField[]) => {
      const trimmed = instruction.trim();
      if (!trimmed || sending) return;

      const userMsg: ChatMessage = {
        id: msgId(),
        role: "user",
        kind: "text",
        text: trimmed,
        context: undefined,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);
      setError(null);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const history = buildHistory(messagesRef.current);
        const res = await optimize(
          { history, instruction: trimmed, document, settings: settings ?? undefined },
          controller.signal,
        );
        pushAssistant(res, true);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // 中断
        } else {
          setError(err instanceof Error ? err.message : "请求失败,请稍后再试");
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setSending(false);
      }
    },
    [sending, settings, pushAssistant],
  );

  /** 中断当前生成 */
  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  }, []);

  /** 应用一条建议(可传入用户修改后的文本);返回是否应用成功 */
  const applySuggestion = useCallback(
    (suggestion: AISuggestion, overrideText?: string): boolean => {
      const target = overrideText ?? suggestion.suggested;
      if (!canApplySuggestion(data, suggestion.path, suggestion.original)) return false;
      // 片段模式:字段值包含 original 时只替换该片段;整段模式:整段替换
      // 用当前 data 同步计算,避免 setState updater 惰性执行导致 ok 标志失效
      const next = applySuggestionValue(data, suggestion.path, suggestion.original, target);
      if (next === undefined) return false;
      onChange(() => next);
      setApplied((prev) => ({ ...prev, [suggestion.id]: target }));
      return true;
    },
    [data, onChange],
  );

  const discardSuggestion = useCallback((id: string) => {
    setApplied((prev) => ({ ...prev, [id]: "" }));
  }, []);

  /** 把整份简历(翻译后)保存为新的本地版本文件;返回是否成功 */
  const saveTranslatedVariant = useCallback(
    async (variantId: string, label: string, translatedData: ResumeData): Promise<{ ok: boolean; error?: string }> => {
      try {
        return await saveVariant({ id: variantId, label, data: translatedData });
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "保存失败" };
      }
    },
    [],
  );

  const clear = useCallback(() => {
    setMessages([]);
    setError(null);
    setApplied({});
  }, []);

  return {
    messages, sending, error, backend, applied, settings, setSettings,
    ensureBackend, send, sendDocument, stop, applySuggestion, discardSuggestion,
    saveTranslatedVariant, clear,
  };
}
