import { useRef, useState } from "react";
import { parseResumeText, type ResumeImportResult } from "../lib/importResume";
import { sectionsOf, type ResumeData } from "../types";

export function ResumeImportDialog({ onClose, onImport }: { onClose: () => void; onImport: (data: ResumeData, filename: string) => void }) {
  const [result, setResult] = useState<ResumeImportResult | null>(null);
  const [rawText, setRawText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const closed = useRef(false);
  const close = () => { closed.current = true; controller.current?.abort(); onClose(); };
  async function upload(file: File) {
    if (!/\.(pdf|docx)$/i.test(file.name)) { setError("首版只支持文字型 PDF 和 DOCX。"); return; }
    if (file.size > 10 * 1024 * 1024) { setError("文件超过 10 MB，请精简后导入。"); return; }
    setBusy(true); setError(""); setResult(null);
    controller.current = new AbortController();
    const timer = setTimeout(() => controller.current?.abort(), 45000);
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/resume/import", { method: "POST", body, signal: controller.current.signal });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data) throw new Error(payload?.error || "解析服务未启动，请启动导入服务后重试。");
      if (!closed.current) { setResult(payload); setRawText(payload.rawText); }
    } catch (reason) { setError(reason instanceof Error && reason.name === "AbortError" ? "解析已取消或超时，请重试。" : reason instanceof Error ? reason.message : "导入失败，请重试。"); }
    finally { clearTimeout(timer); setBusy(false); }
  }
  function reparse() {
    if (!result || !rawText.trim()) { setError("原文不能为空。"); return; }
    const parsed = parseResumeText(rawText, result.filename);
    setResult({ ...parsed, warnings: [...parsed.warnings, ...result.warnings.filter((warning) => warning.includes("扫描页"))] });
    setError("");
  }
  function confirm() {
    if (!result) return;
    if (rawText !== result.rawText) { setError("原文已修改，请先点击“重新解析”。"); return; }
    try { onImport(result.data, result.filename); onClose(); }
    catch { setError("保存新草稿失败，可能是本地空间不足。原简历未被替换。"); }
  }
  return (
    <div className="modal modal-open print-hide" role="dialog" aria-modal="true" aria-labelledby="import-title" onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
      <div className="modal-box max-w-3xl">
        <div className="flex items-center justify-between"><h2 id="import-title" className="text-lg font-bold">导入简历</h2><button className="btn btn-ghost btn-sm" onClick={close}>关闭</button></div>
        <p className="my-3 text-sm opacity-70">支持文字型 PDF、DOCX，最多 10 MB／30 页。扫描件暂不支持。文件将上传到解析服务，处理后不保存原文件；核对后创建新的本地简历。</p>
        <input autoFocus aria-label="选择简历文件" className="file-input w-full" type="file" accept=".pdf,.docx" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
        {busy && <p className="py-4" role="status">正在提取文字并识别模块…</p>}
        {error && <p className="my-3 text-error" role="alert">{error}</p>}
        {result && <>
          <ul className="my-3 list-disc pl-5 text-sm">{result.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
          <div className="grid gap-3 sm:grid-cols-2">
            {([ ["name", "姓名"], ["phone", "电话"], ["email", "邮箱"], ["intention", "求职意向"] ] as const).map(([key, label]) => <label key={key} className="text-sm">{label}<input className="input mt-1 w-full" value={result.data.profile[key]} onChange={(event) => setResult({ ...result, data: { ...result.data, profile: { ...result.data.profile, [key]: event.target.value } } })} /></label>)}
          </div>
          <h3 className="mt-4 font-bold">识别的模块（名称可修改）</h3>
          <div className="my-2 grid gap-2 sm:grid-cols-2">{sectionsOf(result.data).map((section) => <input key={section.id} aria-label={`模块名称：${section.title}`} className="input w-full" value={section.title} onChange={(event) => setResult({ ...result, data: { ...result.data, sections: sectionsOf(result.data).map((item) => item.id === section.id ? { ...item, title: event.target.value } : item) } })} />)}</div>
          <p className="text-sm opacity-70">工作 {result.data.works.length} 段 · 教育 {result.data.edus.length} 段 · 项目 {result.data.projects.length} 段。保存后可继续调整经历与模块。</p>
          <label className="mt-4 block text-sm font-bold" htmlFor="import-raw">提取原文（可修正标题和文字后重新解析）</label>
          <textarea id="import-raw" className="textarea mt-2 h-56 w-full font-mono" value={rawText} onChange={(event) => setRawText(event.target.value)} />
          <div className="modal-action"><button className="btn" onClick={reparse}>重新解析</button><button className="btn btn-neutral" onClick={confirm}>核对完成，保存为新简历</button></div>
        </>}
      </div>
    </div>
  );
}
