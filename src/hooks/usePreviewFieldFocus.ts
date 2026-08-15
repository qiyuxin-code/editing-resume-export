import { useEffect } from "react";

/** 预览区选中文本时,回调对应 data-field-path */
export function usePreviewFieldFocus(onFocus: (path: string) => void) {
  useEffect(() => {
    function resolvePath() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;

      const node = sel.anchorNode;
      if (!node) return;

      const preview = document.querySelector(".print-show");
      const editor = document.querySelector(".editor-pane");
      const el = node instanceof Element ? node : node.parentElement;
      if (!el || !preview?.contains(el) || editor?.contains(el)) return;

      const field = el.closest("[data-field-path]");
      const path = field?.getAttribute("data-field-path");
      if (path) onFocus(path);
    }

    document.addEventListener("mouseup", resolvePath);
    document.addEventListener("keyup", resolvePath);
    return () => {
      document.removeEventListener("mouseup", resolvePath);
      document.removeEventListener("keyup", resolvePath);
    };
  }, [onFocus]);
}
