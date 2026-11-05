import { useCallback, useState } from "react";
import { collectDocumentFields } from "./ai/document";
import { loadSettings } from "./ai/settings";
import type { SelectionContext } from "./ai/types";
import { AIChatPanel } from "./components/AIChatPanel";
import { AIContextMenu } from "./components/AIContextMenu";
import { AIFloatingButton } from "./components/AIFloatingButton";
import { EditorPanel } from "./components/EditorPanel";
import { ResumePreview } from "./components/ResumePreview";
import { ResumeImportDialog } from "./components/ResumeImportDialog";
import { SplitPane } from "./components/SplitPane";
import { useAIChat } from "./hooks/useAIChat";
import { usePreviewFieldFocus } from "./hooks/usePreviewFieldFocus";
import { useResume } from "./hooks/useResume";
import { exportResumePdf } from "./lib/exportPdf";

export default function App() {
  const { data, variant, variants, update, switchVariant, importResume, saveError } = useResume();
  const [importOpen, setImportOpen] = useState(false);
  const chat = useAIChat({ data, onChange: update });
  const [exporting, setExporting] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateHint, setTranslateHint] = useState<string | null>(null);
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

  async function handleTranslateToEnglish(saveAsVariant = false) {
    if (translating || chat.sending) return;
    setTranslateHint(null);

    if (!loadSettings()) {
      setChatOpen(true);
      setTranslateHint("请先配置 AI API Key,然后再点「翻译英文」。");
      return;
    }

    setTranslating(true);
    try {
      const backend = await chat.ensureBackend();
      if (!backend?.available) {
        setChatOpen(true);
        setTranslateHint(backend?.reason ?? "未连接本地 AI 服务,无法翻译。");
        return;
      }

      const document = collectDocumentFields(data);
      const res = saveAsVariant
        ? await chat.translateAndSaveVariant(variant, document)
        : await (async () => {
            const translated = await chat.translateAndApplyAll(document);
            return translated.ok
              ? { ok: true as const }
              : { ok: false as const, error: translated.error ?? "翻译失败" };
          })();

      if (res.ok) {
        setTranslateHint(
          saveAsVariant
            ? `已翻译并保存为英文版(${variant}En),刷新页面后顶栏会出现新版本按钮。`
            : "已一键翻译并应用到当前简历。",
        );
        setChatOpen(true);
      } else {
        setTranslateHint(res.error ?? "翻译失败");
        setChatOpen(true);
      }
    } finally {
      setTranslating(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="navbar print-hide min-h-14 border-b border-base-300 bg-base-100 px-5">
        <div className="flex flex-1 items-center gap-2 font-bold tracking-wide">
          <img src="/favicon.svg" alt="" width={22} height={22} className="size-[22px]" />
          在线简历编辑
        </div>
        <div className="flex flex-none items-center gap-2">
          <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(saveError)} onClick={() => setImportOpen(true)}>导入简历</button>
          {variants.length ? (
            <div className="join">
              {variants.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={Boolean(saveError)}
                  className={`btn join-item btn-sm ${variant === item.id ? "btn-neutral" : "btn-ghost"}`}
                  onClick={() => switchVariant(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={translating || chat.sending}
            onClick={() => handleTranslateToEnglish(false)}
            title="一键把当前简历翻译成英文并自动应用"
          >
            {translating ? "翻译中…" : "翻译英文"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={translating || chat.sending}
            onClick={() => handleTranslateToEnglish(true)}
            title="翻译后保存为 localResumeEn 本地版本文件"
          >
            {translating ? "保存中…" : "翻译并保存"}
          </button>
          <button type="button" className="btn btn-neutral btn-sm" disabled={exporting} onClick={handleExport}>
            {exporting ? "导出中…" : "导出 PDF"}
          </button>
        </div>
      </header>
      {saveError && <div className="print-hide px-5 py-2 text-sm text-error" role="alert">{saveError}</div>}
      {importOpen && <ResumeImportDialog onClose={() => setImportOpen(false)} onImport={importResume} />}
      {translateHint ? (
        <div className="print-hide border-b border-primary/30 bg-primary/5 px-5 py-2 text-sm text-primary">
          {translateHint}
        </div>
      ) : null}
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
        variant={variant}
        chat={chat}
      />
      <AIFloatingButton
        open={chatOpen}
        onToggle={() => setChatOpen((v) => !v)}
        onPositionChange={setFabPos}
      />
    </div>
  );
}
