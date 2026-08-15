import { useCallback, useState } from "react";
import { EditorPanel } from "./components/EditorPanel";
import { ResumePreview } from "./components/ResumePreview";
import { SplitPane } from "./components/SplitPane";
import { AIContextMenu } from "./components/AIContextMenu";
import { AIFloatingButton } from "./components/AIFloatingButton";
import { AIChatPanel } from "./components/AIChatPanel";
import { useResume } from "./hooks/useResume";
import { usePreviewFieldFocus } from "./hooks/usePreviewFieldFocus";
import { exportResumePdf } from "./lib/exportPdf";
import type { SelectionContext } from "./ai/types";

export default function App() {
  const { data, variant, variants, update, switchVariant } = useResume();
  const [exporting, setExporting] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingContext, setPendingContext] = useState<SelectionContext | undefined>(undefined);
  const [fabPos, setFabPos] = useState<{ x: number; y: number } | undefined>(undefined);
  const [focusTarget, setFocusTarget] = useState<{ path: string; seq: number } | undefined>(undefined);

  usePreviewFieldFocus(
    useCallback((path) => setFocusTarget((prev) => ({ path, seq: (prev?.seq ?? 0) + 1 })), []),
  );

  async function handleExport() {
    setExporting(true);
    try {
      const name = `${data.profile.name || "resume"}-${data.profile.intention || "简历"}`;
      await exportResumePdf(name);
    } finally {
      setExporting(false);
    }
  }

  const handleOptimize = useCallback((ctx: SelectionContext) => {
    setPendingContext(ctx);
    setChatOpen(true);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="navbar print-hide min-h-14 border-b border-base-300 bg-base-100 px-5">
        <div className="flex flex-1 items-center gap-2 font-bold tracking-wide">
          <img src="/favicon.svg" alt="" width={22} height={22} className="size-[22px]" />
          在线简历编辑
        </div>
        <div className="flex flex-none items-center gap-2">
          {variants.length ? (
            <div className="join">
              {variants.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`btn join-item btn-sm ${variant === item.id ? "btn-neutral" : "btn-ghost"}`}
                  onClick={() => switchVariant(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          <button type="button" className="btn btn-neutral btn-sm" disabled={exporting} onClick={handleExport}>
            {exporting ? "导出中…" : "导出 PDF"}
          </button>
        </div>
      </header>
      <SplitPane
        left={<EditorPanel data={data} onChange={update} focusTarget={focusTarget} />}
        right={<ResumePreview data={data} />}
      />
      <AIContextMenu data={data} onOptimize={handleOptimize} />
      <AIChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        pendingContext={pendingContext}
        onPendingContextConsumed={() => setPendingContext(undefined)}
        anchor={fabPos}
        data={data}
        onChange={update}
      />
      <AIFloatingButton
        open={chatOpen}
        onToggle={() => setChatOpen((v) => !v)}
        onPositionChange={setFabPos}
      />
    </div>
  );
}
