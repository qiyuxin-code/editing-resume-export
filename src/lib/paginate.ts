export const PAGE_W = 794;
export const PAGE_H = 1123;
const LINE_H = 18;

const BLOCK_SELECTOR =
  ".cv-header, .cv-section > h2, .cv-item-row, .cv-html > p, .cv-html li";

export function computePageStarts(root: HTMLElement): number[] {
  const contentH = root.scrollHeight;
  if (contentH <= PAGE_H + 1) return [0];

  const rootRect = root.getBoundingClientRect();
  const items = [...root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)]
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        top: r.top - rootRect.top,
        bottom: r.bottom - rootRect.top,
        keepWithNext: el.tagName === "H2",
      };
    })
    .filter((b) => b.bottom - b.top > 1);

  const starts: number[] = [0];
  let start = 0;

  while (start + PAGE_H < contentH - 1) {
    const limit = start + PAGE_H;
    let breakAt = limit;

    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      if (b.bottom <= start + 1) continue;
      if (b.top >= limit - 1) break;

      if (b.bottom > limit + 1) {
        if (b.top > start + LINE_H) {
          breakAt = b.top;
          if (i > 0 && items[i - 1].keepWithNext && items[i - 1].top > start) {
            breakAt = items[i - 1].top;
          }
        } else {
          breakAt = start + Math.max(LINE_H, Math.floor((limit - start) / LINE_H) * LINE_H);
        }
        break;
      }
    }

    if (breakAt <= start + LINE_H) breakAt = start + PAGE_H;
    start = breakAt;
    starts.push(start);
    if (starts.length > 30) break;
  }

  return starts;
}
