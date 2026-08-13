import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function SplitPane({ left, right }: { left: ReactNode; right: ReactNode }) {
  const [width, setWidth] = useState(440);
  const dragging = useRef(false);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!dragging.current) return;
      setWidth(Math.min(Math.max(e.clientX, 280), window.innerWidth - 280));
    }
    function onUp() {
      dragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside
        className="editor-pane print-hide max-h-[50vh] w-full overflow-auto bg-base-200 lg:max-h-none lg:shrink-0"
        style={{ ["--editor-w" as string]: `${width}px` } as CSSProperties}
      >
        {left}
      </aside>
      <div
        className="print-hide hidden w-1.5 shrink-0 cursor-col-resize bg-base-300 hover:bg-neutral/40 lg:block"
        onMouseDown={(e) => {
          e.preventDefault();
          dragging.current = true;
          document.body.style.cursor = "col-resize";
          document.body.style.userSelect = "none";
        }}
      />
      <section className="print-show min-w-0 max-h-[50vh] flex-1 overflow-auto bg-base-200 lg:max-h-none">{right}</section>
    </div>
  );
}
