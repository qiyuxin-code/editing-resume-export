import { useState } from "react";
import type { AISuggestion } from "../ai/types";

interface Props {
  suggestion: AISuggestion;
  /** 已应用;"" 表示已忽略 */
  applied: string | undefined;
  apply: (s: AISuggestion, overrideText?: string) => boolean;
  discard: (id: string) => void;
}

function stripHtml(html: string): string {
  const el = document.createElement("div");
  el.innerHTML = html;
  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

/** 整文档 diff 卡片:左右两栏(原文 / 建议),每处带 应用/不应用 icon */
export function AIDocumentDiffCard({ suggestion, applied, apply, discard }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(suggestion.suggested);

  const isApplied = applied !== undefined && applied !== "";
  const isDiscarded = applied === "";
  const original = stripHtml(suggestion.original);
  const suggested = editing ? draft : stripHtml(suggestion.suggested);

  return (
    <div className="card card-border bg-base-100">
      <div className="card-body gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 truncate text-xs font-bold">{suggestion.path}</div>
          <div className="text-xs text-base-content/60">{suggestion.reason}</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* 左:原文 */}
          <div className="overflow-hidden rounded-lg border border-base-300">
            <div className="border-b border-base-300 bg-base-200 px-2 py-1 text-[11px] font-bold">原文</div>
            <div className="max-h-40 overflow-y-auto px-2 py-1.5 text-[12px] leading-relaxed">{original}</div>
          </div>
          {/* 右:建议 */}
          <div className="overflow-hidden rounded-lg border border-success/40">
            <div className="border-b border-success/30 bg-success/10 px-2 py-1 text-[11px] font-bold text-success">
              建议
            </div>
            {editing ? (
              <textarea
                className="textarea w-full max-h-40 min-h-20 resize-y rounded-none text-[12px] leading-relaxed"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            ) : (
              <div className="max-h-40 overflow-y-auto px-2 py-1.5 text-[12px] leading-relaxed text-success">
                {suggested}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => {
                  setEditing(false);
                  setDraft(suggestion.suggested);
                }}
              >
                取消
              </button>
              <button
                type="button"
                className="btn btn-primary btn-xs"
                onClick={() => {
                  if (apply(suggestion, draft)) setEditing(false);
                }}
              >
                应用修改
              </button>
            </>
          ) : (
            <>
              {/* 应用(勾) */}
              <button
                type="button"
                className="btn btn-ghost btn-square btn-xs"
                title={isApplied ? "已应用" : "应用"}
                aria-label={isApplied ? "已应用" : "应用"}
                disabled={isApplied || isDiscarded}
                onClick={() => apply(suggestion)}
              >
                {isApplied ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                    <path fill="currentColor" d="M9 16.2l-4.2-4.2a1 1 0 10-1.4 1.4l5 5a1 1 0 001.4 0l11-11a1 1 0 10-1.4-1.4L9 16.2z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                    <path fill="currentColor" d="M9 16.2l-4.2-4.2a1 1 0 10-1.4 1.4l5 5a1 1 0 001.4 0l11-11a1 1 0 10-1.4-1.4L9 16.2z" />
                  </svg>
                )}
              </button>
              {/* 不应用(叉) */}
              <button
                type="button"
                className="btn btn-ghost btn-square btn-xs"
                title={isDiscarded ? "已忽略" : "不应用"}
                aria-label={isDiscarded ? "已忽略" : "不应用"}
                disabled={isApplied || isDiscarded}
                onClick={() => discard(suggestion.id)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                  <path fill="currentColor" d="M6.2 5.2a1 1 0 011.4 0L12 9.6l4.4-4.4a1 1 0 111.4 1.4L13.4 11l4.4 4.4a1 1 0 01-1.4 1.4L12 12.4l-4.4 4.4a1 1 0 01-1.4-1.4L10.6 11 6.2 6.6a1 1 0 010-1.4z" />
                </svg>
              </button>
              {/* 修改(铅笔) */}
              <button
                type="button"
                className="btn btn-ghost btn-square btn-xs"
                title="修改"
                aria-label="修改"
                onClick={() => setEditing(true)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                  <path fill="currentColor" d="M4 17.3V20h2.7l8-8-2.7-2.7-8 8zM18.4 8.3a.7.7 0 000-1l-1.7-1.7a.7.7 0 00-1 0l-1.3 1.3 2.7 2.7 1.3-1.3z" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
