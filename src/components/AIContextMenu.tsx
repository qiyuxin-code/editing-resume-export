import { useEffect, useRef, useState } from "react";
import type { ResumeData } from "../types";
import { getPathValue } from "../ai/fieldPath";
import type { SelectionContext } from "../ai/types";

interface Props {
  data: ResumeData;
  /** 点击「优化」时回调,携带选中上下文 */
  onOptimize: (ctx: SelectionContext) => void;
}

interface PopoverState {
  x: number;
  y: number;
  context: SelectionContext;
}

const POPOVER_WIDTH = 120;
const POPOVER_HEIGHT = 120;

/**
 * 在可编辑字段内右键弹出「优化」popover。
 * 通过 data-field-path 标注定位所属字段(见 EditorPanel 各控件)。
 */
export function AIContextMenu({ data, onOptimize }: Props) {
  const [pop, setPop] = useState<PopoverState | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function contextMenu(e: MouseEvent) {
      const target = e.target;
      const fieldEl =
        target instanceof Element
          ? target.closest("[data-field-path]")
          : (target as Node | null)?.parentElement?.closest?.("[data-field-path]");
      if (!fieldEl) return;

      e.preventDefault();

      const path = fieldEl.getAttribute("data-field-path") || "";
      const label = fieldEl.getAttribute("data-field-label") || path;
      const fieldValue = getPathValue(data, path);

      const sel = window.getSelection();
      const selected = sel?.toString().trim() || "";
      const inField =
        sel &&
        !sel.isCollapsed &&
        selected &&
        (fieldEl.contains(sel.anchorNode) || fieldEl.contains(sel.focusNode));

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPop({
        x: Math.min(Math.max(8, e.clientX), vw - POPOVER_WIDTH - 8),
        y: Math.min(Math.max(8, e.clientY), vh - POPOVER_HEIGHT - 8),
        context: {
          field: { path, label },
          fieldValue,
          selection: inField ? selected : undefined,
        },
      });
    }

    function clearOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setPop(null);
    }

    document.addEventListener("contextmenu", contextMenu);
    document.addEventListener("keydown", clearOnEscape);
    return () => {
      document.removeEventListener("contextmenu", contextMenu);
      document.removeEventListener("keydown", clearOnEscape);
    };
  }, [data]);

  useEffect(() => {
    if (!pop) return;
    function onPointerDown(e: PointerEvent) {
      if (popRef.current?.contains(e.target as Node)) return;
      setPop(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [pop]);

  if (!pop) return null;

  const { x, y, context } = pop;

  return (
    <div
      ref={popRef}
      className="fixed z-[60]"
      style={{ left: x, top: y, width: POPOVER_WIDTH }}
    >
      <div className="card card-border bg-base-100 shadow-lg">
        <div className="card-body gap-1 p-1.5">
          <button
            type="button"
            className="btn btn-primary btn-sm w-full justify-start"
            onClick={() => {
              onOptimize({ ...context });
              setPop(null);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 32 32" aria-hidden>
              <circle cx="11.5" cy="13" r="2.1" fill="currentColor" />
              <circle cx="20.5" cy="13" r="2.1" fill="currentColor" />
              <path d="M10 18.5c1.8 3.6 10.2 3.6 12 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            优化
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm w-full justify-start"
            onClick={() => {
              onOptimize({ ...context, preset: "把这段内容翻译成英文,保持简历语气专业简洁" });
              setPop(null);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M5 4h14a1 1 0 011 1v10a1 1 0 01-1 1h-6l-3.5 3.2a.5.5 0 01-.84-.37V16H5a1 1 0 01-1-1V5a1 1 0 011-1zm1 2v8h13V6H6zm3.5 1.5l.6 1.3h1.5l.5 1.1-1.1 2.6h-1l.8-1.9-1.3-1.3-1.3 1.3.8 1.9h-1l-1.1-2.6h1.5l.6-1.3h.1zm4.3 0l.6 1.3h1.5l.5 1.1-1.1 2.6h-1l.8-1.9-1.3-1.3-1.3 1.3.8 1.9h-1l-1.1-2.6h1.5l.6-1.3h.1z"
              />
            </svg>
            翻译
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm w-full justify-start"
            onClick={() => {
              onOptimize({ ...context, preset: "检查这段内容的错别字和语法问题,列出需要修正的地方" });
              setPop(null);
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M12 3a9 9 0 11-8.6 11.7L2 21l6.3-1.4A9 9 0 0112 3zm0 2a7 7 0 100 14 7 7 0 000-14zm-1 3h2v5h-2V8zm0 6h2v2h-2v-2z"
              />
            </svg>
            纠错
          </button>
        </div>
      </div>
    </div>
  );
}
