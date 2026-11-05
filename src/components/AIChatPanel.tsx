import { useEffect, useRef, useState } from "react";
import { collectDocumentFields } from "../ai/document";
import { clearSettings, loadSettings, saveSettings as persistSettings } from "../ai/settings";
import type { ChatMessage, SelectionContext } from "../ai/types";
import type { ResumeData } from "../types";
import type { useAIChat } from "../hooks/useAIChat";
import { AIDiffCard } from "./AIDiffCard";
import { AIDocumentDiffCard } from "./AIDocumentDiffCard";
import { AISettingsPanel } from "./AISettingsPanel";
import { IconButton } from "./IconButton";

interface Props {
  open: boolean;
  onClose: () => void;
  /** 右键唤醒时带过来的上下文:显示在输入框上方,等待用户输入优化方向 */
  pendingContext: SelectionContext | undefined;
  onPendingContextConsumed: () => void;
  /** 浮窗机器人位置(视口坐标);面板弹出在该位置附近 */
  anchor?: { x: number; y: number };
  data: ResumeData;
  variant: string;
  chat: ReturnType<typeof useAIChat>;
}

const WELCOME: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    kind: "text",
    text: "我是简历助手🤖。在左侧编辑区选中文字后右键点「优化」;或在下方输入指令优化整份简历。工具栏支持一键翻译、整份优化,翻译后可保存为新版本。",
    createdAt: 0,
  },
];

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M3.4 20.6c-.5-.2-.7-.7-.5-1.2l2.1-5.6a1 1 0 01.7-.6l8.9-1.7a.5.5 0 000-1L5.7 8.8a1 1 0 01-.7-.6l-2.1-5.6c-.2-.5 0-1 .5-1.2.2-.1.4-.1.6 0l17 9.4c.5.3.7.9.4 1.4-.1.2-.3.4-.4.5l-17 9.4c-.2.1-.4.2-.6.1z"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <rect x="3" y="3" width="10" height="10" rx="3" fill="currentColor" />
    </svg>
  );
}

export function AIChatPanel({
  open,
  onClose,
  pendingContext,
  onPendingContextConsumed,
  anchor,
  data,
  variant,
  chat,
}: Props) {
  const [input, setInput] = useState("");
  const [showSettings, setShowSettings] = useState<boolean>(() => loadSettings() === null);
  const [saveHint, setSaveHint] = useState<string | null>(null);
  const [savingVariant, setSavingVariant] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) chat.ensureBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 选中文字后点「翻译/纠错」等预设:带上下文发送,不是整份文档
  useEffect(() => {
    if (!open || !pendingContext?.preset) return;
    const preset = pendingContext.preset;
    const ctx = { ...pendingContext, preset: undefined };
    onPendingContextConsumed();
    chat.send(preset, ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingContext]);

  // 面板打开时,点击面板外部任意位置收起
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const fab = document.querySelector('button[aria-label="收起 AI 助手"], button[aria-label="打开 AI 助手"]');
      if (fab?.contains(e.target as Node)) return;
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, chat.messages, chat.sending]);

  if (!open) return null;

  const allMessages = [...WELCOME, ...chat.messages];

  // 面板定位
  const PANEL_W = 380;
  const PANEL_H = 560;
  const GAP = 10;
  let panelStyle: React.CSSProperties;
  if (anchor) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rightSpace = vw - anchor.x;
    const belowSpace = vh - anchor.y;
    const left = rightSpace >= PANEL_W + GAP ? anchor.x + GAP : Math.max(8, anchor.x - PANEL_W - GAP);
    const top =
      belowSpace >= PANEL_H + GAP
        ? anchor.y + GAP
        : Math.max(8, anchor.y - PANEL_H - GAP);
    panelStyle = {
      left: Math.min(Math.max(8, left), vw - PANEL_W - 8),
      top: Math.min(Math.max(8, top), vh - PANEL_H - 8),
    };
  } else {
    panelStyle = { right: 20, bottom: 56 + 20 + 12 };
  }

  function submit() {
    const v = input.trim();
    if (!v || chat.sending) return;
    chat.send(v, pendingContext);
    setInput("");
    if (pendingContext) onPendingContextConsumed();
  }

  function handleSaveSettings(settings: { apiKey: string; model: string }) {
    persistSettings(settings);
    chat.setSettings(settings);
    setShowSettings(false);
  }

  function handleClearSettings() {
    clearSettings();
    chat.setSettings(null);
  }

  return (
    <div
      ref={panelRef}
      className="fixed z-[70] flex h-[560px] max-h-[75vh] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
      style={panelStyle}
    >
      {/* header */}
      <div className="navbar min-h-12 border-b border-base-300 bg-base-200 px-3">
        <div className="flex flex-1 items-center gap-2">
          <img src="/favicon.svg" alt="" width={22} height={22} className="size-[22px]" />
          <span className="font-bold">AI 简历助手</span>
        </div>
        <IconButton
          icon="settings"
          label={showSettings ? "关闭设置" : "设置"}
          onClick={() => setShowSettings((v) => !v)}
        />
        <button type="button" className="btn btn-ghost btn-square btn-sm" aria-label="关闭" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <path
              fill="currentColor"
              d="M6.2 5.2a1 1 0 011.4 0L12 9.6l4.4-4.4a1 1 0 111.4 1.4L13.4 11l4.4 4.4a1 1 0 01-1.4 1.4L12 12.4l-4.4 4.4a1 1 0 01-1.4-1.4L10.6 11 6.2 6.6a1 1 0 010-1.4z"
            />
          </svg>
        </button>
      </div>

      {showSettings ? (
        <AISettingsPanel
          initial={chat.settings}
          onSave={handleSaveSettings}
          onClear={handleClearSettings}
          onClose={() => setShowSettings(false)}
        />
      ) : (
        <>
          {/* backend notice */}
          {chat.backend && !chat.backend.available ? (
            <div className="border-b border-warning/40 bg-warning/10 px-3 py-1.5 text-xs text-warning">
              未连接本地 AI 服务({chat.backend.reason})。纯编辑功能不受影响。
            </div>
          ) : null}

          {/* messages */}
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {allMessages.map((m, i) =>
              m.role === "user" ? (
                <div key={m.id ?? i} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-[13px] leading-relaxed text-primary-content">
                    {m.text}
                  </div>
                </div>
              ) : m.kind === "suggestions" && m.suggestions?.length ? (
                <div key={m.id ?? i} className="space-y-2">
                  {m.documentMode ? (
                    m.suggestions.map((s) => (
                      <AIDocumentDiffCard
                        key={s.id}
                        suggestion={s}
                        applied={chat.applied[s.id]}
                        apply={chat.applySuggestion}
                        discard={chat.discardSuggestion}
                      />
                    ))
                  ) : (
                    m.suggestions.map((s) => (
                      <AIDiffCard
                        key={s.id}
                        suggestion={s}
                        applied={chat.applied[s.id]}
                        apply={chat.applySuggestion}
                        discard={chat.discardSuggestion}
                      />
                    ))
                  )}
                </div>
              ) : (
                <div key={m.id ?? i} className="flex justify-start">
                  <div className="max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-base-200 px-3 py-2 text-[13px] leading-relaxed">
                    {m.text}
                  </div>
                </div>
              ),
            )}
            {chat.sending ? (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-base-200 px-3 py-2 text-[13px] text-base-content/60">
                  正在处理…
                </div>
              </div>
            ) : null}
            {chat.error ? (
              <div className="rounded-lg bg-error/10 px-3 py-2 text-xs text-error">{chat.error}</div>
            ) : null}
            {saveHint ? (
              <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-primary">
                {saveHint}
              </div>
            ) : null}
          </div>

          {/* 快捷工具栏 + 选中内容 + input */}
          <div className="border-t border-base-300 bg-base-100 p-2">
            {/* 快捷操作:翻译 / 优化 / 翻译并保存 */}
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                disabled={chat.sending}
                onClick={() => {
                  chat.translateAndApplyAll(collectDocumentFields(data));
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M5 4h14a1 1 0 011 1v10a1 1 0 01-1 1h-6l-3.5 3.2a.5.5 0 01-.84-.37V16H5a1 1 0 01-1-1V5a1 1 0 011-1zm1 2v8h13V6H6zm3.5 1.5l.6 1.3h1.5l.5 1.1-1.1 2.6h-1l.8-1.9-1.3-1.3-1.3 1.3.8 1.9h-1l-1.1-2.6h1.5l.6-1.3h.1zm4.3 0l.6 1.3h1.5l.5 1.1-1.1 2.6h-1l.8-1.9-1.3-1.3-1.3 1.3.8 1.9h-1l-1.1-2.6h1.5l.6-1.3h.1z"
                  />
                </svg>
                翻译
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                disabled={chat.sending}
                onClick={() => {
                  chat.sendDocument(
                    "优化整份简历,使表达更专业简洁,突出量化成果,只列出需要修改的字段",
                    collectDocumentFields(data),
                  );
                }}
              >
                <svg width="13" height="13" viewBox="0 0 32 32" aria-hidden>
                  <circle cx="11.5" cy="13" r="2.1" fill="currentColor" />
                  <circle cx="20.5" cy="13" r="2.1" fill="currentColor" />
                  <path d="M10 18.5c1.8 3.6 10.2 3.6 12 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
                优化
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                disabled={chat.sending || savingVariant}
                onClick={async () => {
                  setSaveHint(null);
                  setSavingVariant(true);
                  const res = await chat.translateAndSaveVariant(variant, collectDocumentFields(data));
                  setSavingVariant(false);
                  if (res.ok) {
                    setSaveHint(`已翻译并保存为「英文版」(${res.variantId}),刷新页面后顶栏会出现新版本按钮。`);
                  } else {
                    setSaveHint(`翻译并保存失败:${res.error ?? "未知错误"}`);
                  }
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                  />
                </svg>
                翻译并保存
              </button>
            </div>

            {/* selection banner */}
            {pendingContext ? (
              <div className="mb-2 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-primary">
                    将优化{pendingContext.selection ? "选中内容" : "整段内容"}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-square btn-xs"
                    title="清除选择"
                    aria-label="清除选择"
                    onClick={onPendingContextConsumed}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden>
                      <path
                        fill="currentColor"
                        d="M6.2 5.2a1 1 0 011.4 0L12 9.6l4.4-4.4a1 1 0 111.4 1.4L13.4 11l4.4 4.4a1 1 0 01-1.4 1.4L12 12.4l-4.4 4.4a1 1 0 01-1.4-1.4L10.6 11 6.2 6.6a1 1 0 010-1.4z"
                      />
                    </svg>
                  </button>
                </div>
                <div className="max-h-16 overflow-y-auto text-[12px] leading-relaxed text-base-content/80">
                  {pendingContext.selection
                    ? `「${pendingContext.selection}」`
                    : pendingContext.field?.label || "当前字段内容"}
                </div>
              </div>
            ) : null}

            {/* input */}
            <div className="flex w-full items-end gap-1.5">
              <textarea
                ref={inputRef}
                className="textarea textarea-bordered min-h-10 w-full resize-none text-[13px]"
                rows={1}
                placeholder={pendingContext ? "请输入优化方向如star法则" : "请输入优化指令,或使用上方快捷操作…"}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              {chat.sending ? (
                <button
                  type="button"
                  className="btn btn-neutral btn-square"
                  title="停止生成"
                  aria-label="停止生成"
                  onClick={chat.stop}
                >
                  <StopIcon />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-square"
                  title="发送"
                  aria-label="发送"
                  disabled={!input.trim()}
                  onClick={submit}
                >
                  <SendIcon />
                </button>
              )}
            </div>
            <div className="mt-1 px-1 text-[11px] text-base-content/50">
              Enter 发送 · Shift+Enter 换行 · 建议可逐条使用/不使用/修改
            </div>
          </div>
        </>
      )}
    </div>
  );
}
