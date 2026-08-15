import { useState } from "react";
import type { AISuggestion } from "../ai/types";

interface Props {
  suggestion: AISuggestion;
  /** 已应用(写入成功);"" 表示已丢弃 */
  applied: string | undefined;
  apply: (s: AISuggestion, overrideText?: string) => boolean;
  discard: (id: string) => void;
}

function stripHtml(html: string): string {
  const el = document.createElement("div");
  el.innerHTML = html;
  return (el.textContent || "").replace(/\s+/g, " ").trim();
}

/** 简单行内 diff:找共同前缀/后缀,中间部分分别标删除/新增 */
function diffTexts(original: string, suggested: string): { before: string; del: string; ins: string; after: string } {
  const a = stripHtml(original);
  const b = stripHtml(suggested);
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }
  return {
    before: a.slice(0, prefix),
    del: a.slice(prefix, a.length - suffix),
    ins: b.slice(prefix, b.length - suffix),
    after: a.slice(a.length - suffix),
  };
}

export function AIDiffCard({ suggestion, applied, apply, discard }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(suggestion.suggested);

  const isApplied = applied !== undefined && applied !== "";
  const isDiscarded = applied === "";
  const d = diffTexts(suggestion.original, suggestion.suggested);

  return (
    <div className="card card-border bg-base-100">
      <div className="card-body gap-2 p-3">
        <div className="text-xs text-base-content/70">{suggestion.reason}</div>

        {!editing ? (
          <div className="overflow-hidden rounded-lg border border-base-300">
            <div className="border-b border-base-300 bg-base-200 px-3 py-1 text-xs font-bold">建议修改</div>
            <div className="space-y-1.5 px-3 py-2 text-[13px] leading-relaxed">
              {d.before ? <span>{d.before}</span> : null}
              {d.del ? <del className="rounded bg-error/15 px-0.5 text-error">{d.del}</del> : null}
              {d.ins ? <ins className="rounded bg-success/45 px-0.5 font-medium text-success-content">{d.ins}</ins> : null}
              {d.after ? <span>{d.after}</span> : null}
            </div>
          </div>
        ) : (
          <textarea
            className="textarea w-full text-[13px] leading-relaxed"
            rows={6}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm flex-1"
            disabled={isApplied || isDiscarded}
            onClick={() => {
              if (apply(suggestion, editing ? draft : undefined)) {
                setEditing(false);
              }
            }}
          >
            {isApplied ? "已应用" : "使用"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm flex-1"
            disabled={isApplied || isDiscarded}
            onClick={() => discard(suggestion.id)}
          >
            {isDiscarded ? "已忽略" : "不使用"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (editing) {
                setEditing(false);
                setDraft(suggestion.suggested);
              } else {
                setEditing(true);
              }
            }}
          >
            {editing ? "取消" : "修改"}
          </button>
        </div>
      </div>
    </div>
  );
}
