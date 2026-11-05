import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { PAGE_H, pageTopMargin, sliceHeightForPage } from "./paginate";

function withoutModernColors(css: string) {
  return css
    .replace(/oklch\((?:[^()]|\([^()]*\))*\)/gi, "#111111")
    .replace(/oklab\((?:[^()]|\([^()]*\))*\)/gi, "#111111")
    .replace(/color-mix\((?:[^()]|\([^()]*\))*\)/gi, "#111111");
}

function neutralizeModernColors(doc: Document) {
  doc.querySelectorAll("style").forEach((node) => {
    node.textContent = withoutModernColors(node.textContent || "");
  });
  for (const sheet of [...doc.styleSheets]) {
    try {
      for (const rule of [...sheet.cssRules]) {
        if (!(rule instanceof CSSStyleRule)) continue;
        for (const prop of [...rule.style]) {
          const value = rule.style.getPropertyValue(prop);
          if (!/oklch|oklab|color-mix/.test(value)) continue;
          const next = /background|shadow/i.test(prop) ? "#ffffff" : "#111111";
          rule.style.setProperty(prop, next, rule.style.getPropertyPriority(prop));
        }
      }
    } catch {
      /* ignore cross-origin sheets */
    }
  }
}

const LINK_COLOR = "#0563c1";

/** html2canvas 对 <a> 和内联背景色渲染不稳定，导出前在 clone 里替换成普通文本节点。 */
function prepareCloneForCanvas(doc: Document, root: HTMLElement) {
  neutralizeModernColors(doc);
  root.querySelectorAll("a[href]").forEach((node) => {
    const a = node as HTMLAnchorElement;
    const span = doc.createElement("span");
    while (a.firstChild) span.appendChild(a.firstChild);
    if (!span.textContent?.trim()) span.textContent = a.getAttribute("href") || "";
    span.style.color = LINK_COLOR;
    span.style.textDecoration = "none";
    span.style.background = "transparent";
    span.style.display = "inline";
    a.replaceWith(span);
  });
  const view = doc.defaultView;
  if (!view) return;
  root.querySelectorAll(".cv-html *").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const display = view.getComputedStyle(node).display;
    if (display !== "inline" && display !== "inline-block") return;
    node.style.backgroundColor = "transparent";
  });
}

/** 分页测量节点在视口外，html2canvas 可能漏绘链接文字；导出时短暂移入视口。 */
function pinMeasureElementForCapture(el: HTMLElement) {
  const wrap = el.parentElement;
  if (!wrap) return () => {};
  const saved = { className: wrap.className, style: wrap.style.cssText };
  wrap.className = "";
  wrap.style.cssText =
    "position:fixed;left:0;top:0;width:794px;opacity:0;pointer-events:none;z-index:-1;overflow:visible;";
  return () => {
    wrap.className = saved.className;
    wrap.style.cssText = saved.style;
  };
}

function collectHttpLinks(root: HTMLElement) {
  const origin = root.getBoundingClientRect();
  return [...root.querySelectorAll<HTMLAnchorElement>("a[href]")].flatMap((a) => {
    const href = a.href?.trim();
    if (!href || !/^https?:\/\//i.test(href)) return [];
    const r = a.getBoundingClientRect();
    return [
      {
        href,
        x: r.left - origin.left,
        y: r.top - origin.top,
        w: r.width,
        h: r.height,
      },
    ];
  });
}

export async function exportResumePdf(filename: string) {
  const el = document.querySelector<HTMLElement>(".resume-page.measure");
  if (!el) return;

  const starts = (el.dataset.pageStarts || "0")
    .split(",")
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n));

  const restoreCapture = pinMeasureElementForCapture(el);
  let links: ReturnType<typeof collectHttpLinks> = [];
  let canvas: HTMLCanvasElement;
  try {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    links = collectHttpLinks(el);
    canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      onclone: (doc, clone) => prepareCloneForCanvas(doc, clone),
    });
  } finally {
    restoreCapture();
  }

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageW = 210;
  const pageH = 297;
  const ratio = canvas.width / el.offsetWidth;
  const mmPerPx = pageW / el.offsetWidth;

  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const next = starts[i + 1] ?? start + PAGE_H;
    const topMargin = pageTopMargin(i);
    const sliceH = sliceHeightForPage(start, next, i);
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = Math.round(PAGE_H * ratio);
    const ctx = slice.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(
      canvas,
      0,
      Math.round(start * ratio),
      canvas.width,
      Math.round(sliceH * ratio),
      0,
      Math.round(topMargin * ratio),
      canvas.width,
      Math.round(sliceH * ratio),
    );
    if (i > 0) pdf.addPage();
    pdf.addImage(slice.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, pageW, pageH);
    for (const link of links) {
      if (link.y + link.h <= start || link.y >= start + sliceH) continue;
      pdf.link(
        link.x * mmPerPx,
        (link.y - start + topMargin) * mmPerPx,
        link.w * mmPerPx,
        link.h * mmPerPx,
        { url: link.href },
      );
    }
  }

  const name = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  pdf.save(name);
}
