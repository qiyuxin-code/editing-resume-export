import { useLayoutEffect, useRef, useState } from "react";
import type { ResumeData } from "../types";
import { PAGE_H, PAGE_W, computePageStarts, pageTopMargin, sliceHeightForPage } from "../lib/paginate";
import { ResumeDocument } from "./ResumeDocument";

export function ResumePreview({ data }: { data: ResumeData }) {
  const measureRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [starts, setStarts] = useState([0]);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;

    const update = () => setStarts(computePageStarts(el));
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    void document.fonts?.ready.then(update);
    return () => ro.disconnect();
  }, [data]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () => {
      const w = wrap.clientWidth - 48;
      setScale(Math.min(1, Math.max(0.45, w / PAGE_W)));
    };
    update();
    const ob = new ResizeObserver(update);
    ob.observe(wrap);
    return () => ob.disconnect();
  }, []);

  const pages = starts.length;

  return (
    <div className="min-h-full p-6" ref={wrapRef}>
      <div
        className="relative flex flex-col items-center gap-4"
        style={{ height: pages * PAGE_H * scale + (pages - 1) * 16 }}
      >
        <div className="resume-measure-host" aria-hidden>
          <div ref={measureRef} className="resume-page measure" data-page-starts={starts.join(",")}>
            <ResumeDocument data={data} />
          </div>
        </div>
        {starts.map((start, i) => {
          const next = starts[i + 1] ?? start + PAGE_H;
          const topMargin = pageTopMargin(i);
          const sliceH = sliceHeightForPage(start, next, i);
          const pageStyle: React.CSSProperties =
            typeof CSS !== "undefined" && CSS.supports("zoom", "1")
              ? { zoom: scale, width: PAGE_W, height: PAGE_H }
              : {
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  width: PAGE_W,
                  height: PAGE_H,
                };
          return (
            <div
              key={`${start}-${i}`}
              className="relative bg-white shadow-[0_8px_24px_rgba(20,24,40,0.18)]"
              style={{ width: PAGE_W * scale, height: PAGE_H * scale }}
            >
              <div className="export-page origin-top-left" style={pageStyle}>
                <div className="page-clip">
                  <div className="page-body" style={{ paddingTop: topMargin }}>
                    <div className="page-slice" style={{ height: sliceH }}>
                      <div className="page-shift" style={{ transform: `translateY(${-start}px)` }}>
                        <ResumeDocument data={data} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
