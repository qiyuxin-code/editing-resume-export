import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  open: boolean;
  onToggle: () => void;
  /** 拖拽结束后回调当前位置(视口坐标,用于面板定位) */
  onPositionChange?: (pos: { x: number; y: number }) => void;
  /** 外部强制位置(面板打开时定位到面板右下角);有值时按钮跟随该位置且不可拖拽 */
  positionOverride?: { x: number; y: number };
}

const BTN_SIZE = 56; // size-14
const MARGIN = 8;
const YELLOW = "#f5c518"; // 与 favicon.svg 一致

/** 页面浮窗机器人:可拖拽到任意位置,黄色笑脸与项目 favicon 一致;面板打开时定位到面板右下角 */
export function AIFloatingButton({ open, onToggle, onPositionChange, positionOverride }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const posRef = useRef<{ x: number; y: number } | null>(null);
  posRef.current = pos;
  const onPositionChangeRef = useRef(onPositionChange);
  onPositionChangeRef.current = onPositionChange;
  const suppressClickUntilRef = useRef(0);

  const clamp = useCallback((x: number, y: number) => {
    const maxX = Math.max(MARGIN, window.innerWidth - BTN_SIZE - MARGIN);
    const maxY = Math.max(MARGIN, window.innerHeight - BTN_SIZE - MARGIN);
    return {
      x: Math.min(Math.max(x, MARGIN), maxX),
      y: Math.min(Math.max(y, MARGIN), maxY),
    };
  }, []);

  useEffect(() => {
    if (positionOverride) return; // 外部定位时不响应拖拽
    function move(e: PointerEvent) {
      const d = drag.current;
      if (!d) return;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
        d.moved = true;
        setDragging(true);
        document.body.style.userSelect = "none";
      }
      const next = clamp(d.origX + e.clientX - d.startX, d.origY + e.clientY - d.startY);
      // 同步更新 ref 与 state,保证 up 时能读到最新位置
      posRef.current = next;
      setPos(next);
    }
    function up() {
      const d = drag.current;
      drag.current = null;
      if (d?.moved) {
        setDragging(false);
        document.body.style.userSelect = "";
        // 抑制紧随 pointerup 的 click(拖拽不算点击);300ms 后自动失效,
        // 避免 headless/无 click 环境下标志残留吞掉下一次点击
        suppressClickUntilRef.current = Date.now() + 300;
        // 拖拽结束立即上报位置(供面板定位)
        if (posRef.current) onPositionChangeRef.current?.(posRef.current);
      }
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [clamp, positionOverride]);

  function onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (positionOverride) return; // 外部定位时不拖拽
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos?.x ?? rect.left,
      origY: pos?.y ?? rect.top,
      moved: false,
    };
  }

  function handleClick() {
    // 拖拽刚结束(300ms 内):抑制紧随其后的 click,避免误触发开关
    if (Date.now() < suppressClickUntilRef.current) return;
    onToggle();
  }

  const style = positionOverride
    ? { left: positionOverride.x, top: positionOverride.y }
    : pos
      ? { left: pos.x, top: pos.y }
      : { right: 20, bottom: 20 };

  return (
    <button
      type="button"
      aria-label={open ? "收起 AI 助手" : "打开 AI 助手"}
      title={open ? "收起 AI 助手" : "打开 AI 助手"}
      className="btn btn-circle fixed z-[70] size-14 touch-none shadow-xl transition-shadow hover:shadow-2xl"
      style={{
        ...style,
        backgroundColor: YELLOW,
        borderColor: "#d4a800",
        color: "#1a1a1a",
        cursor: positionOverride ? "pointer" : dragging ? "grabbing" : "grab",
        userSelect: "none",
      }}
      onPointerDown={onPointerDown}
      onClick={handleClick}
    >
      {open ? (
        <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
          <path
            fill="currentColor"
            d="M8.2 7.2a1 1 0 011.4 0L16 13.6l6.4-6.4a1 1 0 111.4 1.4L17.4 15l6.4 6.4a1 1 0 01-1.4 1.4L16 16.4l-6.4 6.4a1 1 0 01-1.4-1.4L14.6 15 8.2 8.6a1 1 0 010-1.4z"
          />
        </svg>
      ) : (
        <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
          <circle cx="11.5" cy="13" r="2.1" fill="currentColor" />
          <circle cx="20.5" cy="13" r="2.1" fill="currentColor" />
          <path
            d="M10 18.5c1.8 3.6 10.2 3.6 12 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}
