import { useEffect } from "react";

/** 预览区点击内容时,回调对应 data-field-path */
export function usePreviewFieldFocus(onFocus: (path: string) => void) {
  useEffect(() => {
    const preview = document.querySelector<HTMLElement>(".print-show");
    if (!preview) return;

    function onClick(e: MouseEvent) {
      const target = e.target;
      if (!(target instanceof Element) || !preview?.contains(target)) return;

      const field = target.closest("[data-field-path]");
      const path = field?.getAttribute("data-field-path");
      if (!path) return;

      if (target.closest("a")) e.preventDefault();
      onFocus(path);
    }

    preview.addEventListener("click", onClick);
    return () => preview.removeEventListener("click", onClick);
  }, [onFocus]);
}
