export const PAGE_W = 794;
export const PAGE_H = 1123;
/** 续页顶部留白，避免贴页边裁字 */
export const PAGE_BREAK_TOP = 16;
/** 每页底部留白，分页时提前换页 */
export const PAGE_BREAK_BOTTOM = 16;
/** 首页底部留白更小，尽量占满第一页 */
export const PAGE_BREAK_BOTTOM_FIRST = 8;
const LINE_H = 18;

/** 用细粒度块分页，避免整段 cv-item 过早换页留白 */
const BLOCK_SELECTOR =
  ".cv-header, .cv-section > h2, .cv-item-row, .cv-html > p, .cv-html li";

type Block = { top: number; bottom: number; keepWithNext: boolean };

export function pageTopMargin(pageIndex: number) {
  return pageIndex > 0 ? PAGE_BREAK_TOP : 0;
}

export function pageBottomMargin(pageIndex: number) {
  return pageIndex === 0 ? PAGE_BREAK_BOTTOM_FIRST : PAGE_BREAK_BOTTOM;
}

/** 当前页可容纳的文档高度（不含页边留白） */
export function usableHeightForPage(pageIndex: number) {
  return PAGE_H - pageTopMargin(pageIndex) - pageBottomMargin(pageIndex);
}

export function contentLimitForPage(pageIndex: number, start: number) {
  return start + usableHeightForPage(pageIndex);
}

function measureBlock(el: HTMLElement, rootRect: DOMRect): Block {
  const r = el.getBoundingClientRect();
  const marginBottom = Number.parseFloat(getComputedStyle(el).marginBottom) || 0;
  return {
    top: r.top - rootRect.top,
    bottom: r.bottom - rootRect.top + marginBottom,
    keepWithNext: el.tagName === "H2",
  };
}

function collectBlocks(root: HTMLElement, rootRect: DOMRect): Block[] {
  return [...root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)]
    .map((el) => measureBlock(el, rootRect))
    .filter((b) => b.bottom - b.top > 0.5)
    .sort((a, b) => a.top - b.top || a.bottom - b.bottom);
}

function isBlockSplit(block: Block, cut: number): boolean {
  return block.top < cut - 0.5 && block.bottom > cut + 0.5;
}

/** 若裁切线落在块中间，把裁切线上移到块顶，避免文字被截断 */
function snapBreakSafe(blocks: Block[], start: number, cut: number): number {
  let safe = cut;
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of blocks) {
      if (!isBlockSplit(b, safe)) continue;
      if (b.top > start + LINE_H) {
        const next = Math.min(safe, b.top);
        if (next !== safe) {
          safe = next;
          changed = true;
        }
      }
    }
  }
  return safe;
}

function breakForPage(blocks: Block[], start: number, limit: number): number {
  let breakAt = start + LINE_H;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.bottom <= start + 0.5) continue;
    if (b.top >= limit) break;

    if (b.bottom <= limit) {
      breakAt = Math.max(breakAt, b.bottom);
      continue;
    }

    const remaining = limit - Math.max(b.top, start);
    const height = b.bottom - b.top;

    if (b.top > start + LINE_H && height > remaining + 0.5) {
      breakAt = b.top;
      if (i > 0 && blocks[i - 1].keepWithNext && blocks[i - 1].top > start + LINE_H) {
        breakAt = blocks[i - 1].top;
      }
      break;
    }

    if (b.top > start + 0.5) {
      breakAt = b.top;
      break;
    }

    breakAt = Math.min(limit, b.bottom);
    break;
  }

  return snapBreakSafe(blocks, start, Math.max(breakAt, start + LINE_H));
}

export function sliceHeightForPage(start: number, nextStart: number, pageIndex: number): number {
  const slice = Math.max(LINE_H, nextStart - start);
  const slot = usableHeightForPage(pageIndex);
  return Math.min(slice, slot);
}

export function computePageStarts(root: HTMLElement): number[] {
  const contentH = root.scrollHeight;
  if (contentH <= PAGE_H + 1) return [0];

  const rootRect = root.getBoundingClientRect();
  const blocks = collectBlocks(root, rootRect);

  const starts: number[] = [0];
  let start = 0;

  while (start < contentH - 1) {
    const pageIndex = starts.length - 1;
    const usable = usableHeightForPage(pageIndex);

    // 剩余内容能放进一页时不再分页，避免尾部留白单独成页
    if (contentH - start <= usable + 1) break;

    const limit = start + usable;
    let breakAt = breakForPage(blocks, start, limit);

    if (breakAt <= start + LINE_H) {
      breakAt = Math.min(limit, contentH);
    }

    if (breakAt <= start + LINE_H || breakAt >= contentH - 1) break;

    start = breakAt;
    starts.push(start);
    if (starts.length > 30) break;
  }

  return starts;
}
