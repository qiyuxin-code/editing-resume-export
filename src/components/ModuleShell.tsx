import { useState, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { moduleClass, moduleHeadClass } from "../ui";
import { IconButton } from "./IconButton";

export function isSortInteractive(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("input, textarea, select, button, a, [contenteditable='true']"));
}

export function DragHandle({ label }: { label: string }) {
  return (
    <span title="拖拽排序" aria-label={`${label}拖拽排序`} className="inline-flex px-1 opacity-60">
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
        <path
          fill="currentColor"
          d="M8 6a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm8 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3zM8 13.5A1.5 1.5 0 118 10a1.5 1.5 0 010 3.5zm8 0a1.5 1.5 0 110-3.5 1.5 1.5 0 010 3.5zM8 21a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm8 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"
        />
      </svg>
    </span>
  );
}

export type SortGhost = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
};

export function SortGhostCard({ ghost }: { ghost: SortGhost }) {
  return (
    <div
      className="card card-border pointer-events-none fixed z-50 overflow-hidden bg-base-100 shadow-xl"
      style={{
        left: ghost.x,
        top: ghost.y,
        width: ghost.w,
        height: ghost.h,
        opacity: 0.92,
      }}
    >
      <div className="px-4 py-3.5 font-bold">{ghost.title}</div>
    </div>
  );
}

export function ModuleShell({
  id,
  title,
  summary,
  open,
  onTitleChange,
  onDelete,
  dragging,
  sortable = true,
  onSortPointerDown,
  children,
}: {
  id: string;
  title: string;
  summary?: string;
  open: boolean;
  onTitleChange: (title: string) => void;
  onDelete?: () => void;
  dragging?: boolean;
  sortable?: boolean;
  onSortPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <section
      data-module-id={id}
      data-module-sortable={sortable ? "true" : undefined}
      className={`${moduleClass} ${dragging ? "border-dashed opacity-40" : ""}`}
    >
      <div
        className={`${moduleHeadClass} ${sortable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
        onPointerDown={onSortPointerDown}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {sortable ? <DragHandle label={title} /> : null}
          {editing ? (
            <input
              autoFocus
              className="input input-ghost min-w-0 flex-1 border-0 bg-transparent font-bold outline-none"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setEditing(false);
              }}
            />
          ) : (
            <span className="min-w-0 flex-1 truncate font-bold">{title}</span>
          )}
          {!open && summary ? <span className="hidden max-w-32 truncate text-xs font-normal opacity-60 sm:inline">{summary}</span> : null}
        </span>
        <span className="flex shrink-0 items-center">
          <IconButton
            label="重命名模块"
            icon="edit"
            onClick={() => setEditing(true)}
          />
          {onDelete ? <IconButton label="删除模块" onClick={onDelete} /> : null}
          <span className="px-1 opacity-60">{open ? "▾" : "▸"}</span>
        </span>
      </div>
      {open ? children : null}
    </section>
  );
}

export function ItemShell({
  id,
  group,
  title,
  summary,
  open,
  onDelete,
  dragging,
  onSortPointerDown,
  children,
}: {
  id: string;
  group: string;
  title: string;
  summary?: string;
  open: boolean;
  onDelete: () => void;
  dragging?: boolean;
  onSortPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  return (
    <div
      data-item-id={id}
      data-item-group={group}
      className={`border-t border-base-300 ${dragging ? "border-dashed opacity-40" : ""}`}
    >
      <div
        className="flex cursor-grab items-center gap-1 px-4 py-2.5 active:cursor-grabbing"
        onPointerDown={(e) => {
          e.stopPropagation();
          onSortPointerDown(e);
        }}
      >
        <DragHandle label={title} />
        <div className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-bold">{title || "未填写"}</div>
          {summary ? <div className="truncate text-xs font-normal opacity-60">{summary}</div> : null}
        </div>
        <IconButton label="删除" onClick={onDelete} />
        <span className="px-1 opacity-60">{open ? "▾" : "▸"}</span>
      </div>
      {open ? <div className="px-4 pb-4">{children}</div> : null}
    </div>
  );
}
