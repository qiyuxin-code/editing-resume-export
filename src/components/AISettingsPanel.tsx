import { useState } from "react";
import { MODEL_OPTIONS, type AISettings } from "../ai/settings";

interface Props {
  initial: AISettings | null;
  onSave: (settings: AISettings) => void;
  onClear: () => void;
  onClose: () => void;
}

function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

/** AI 设置:显示当前配置信息,可修改、可清空 */
export function AISettingsPanel({ initial, onSave, onClear, onClose }: Props) {
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? "");
  const [model, setModel] = useState(initial?.model ?? MODEL_OPTIONS[0].id);
  const [showKey, setShowKey] = useState(false);
  const [showFullKey, setShowFullKey] = useState(false);

  const hasSaved = Boolean(initial);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <div className="flex items-center gap-2">
        <div>
          <div className="font-bold">AI 设置</div>
          <div className="text-[11px] text-base-content/60">API Key 只保存在你的浏览器本地</div>
        </div>
      </div>

      {/* 当前配置信息 */}
      {hasSaved ? (
        <div className="rounded-lg border border-base-300 bg-base-200/60 px-3 py-2">
          <div className="mb-1 text-[11px] font-bold text-base-content/70">当前配置</div>
          <div className="space-y-1 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base-content/60">API Key</span>
              <span className="flex items-center gap-1 font-mono">
                {showFullKey ? initial!.apiKey : maskKey(initial!.apiKey)}
                <button
                  type="button"
                  className="btn btn-ghost btn-square btn-xs"
                  title={showFullKey ? "隐藏" : "显示完整 Key"}
                  aria-label={showFullKey ? "隐藏完整 Key" : "显示完整 Key"}
                  onClick={() => setShowFullKey((v) => !v)}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
                    <path
                      fill="currentColor"
                      d="M12 5c-5 0-9 4.5-9 7s4 7 9 7 9-4.5 9-7-4-7-9-7zm0 2c3.6 0 6.6 3 7 5-.4 2-3.4 5-7 5s-6.6-3-7-5c.4-2 3.4-5 7-5zm0 2a3 3 0 100 6 3 3 0 000-6zm0 2a1 1 0 110 2 1 1 0 010-2z"
                    />
                  </svg>
                </button>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-base-content/60">模型</span>
              <span className="font-medium">
                {MODEL_OPTIONS.find((m) => m.id === initial!.model)?.label ?? initial!.model}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-xs mt-2 gap-1 text-error"
            onClick={onClear}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M9 3h6a1 1 0 011 1v1h4a1 1 0 110 2h-1v12a3 3 0 01-3 3H8a3 3 0 01-3-3V7H4a1 1 0 110-2h4V4a1 1 0 011-1zm1 3h4V5h-4v1zM7 7v12a1 1 0 001 1h8a1 1 0 001-1V7H7zm3 3a1 1 0 012 0v7a1 1 0 11-2 0v-7zm4 0a1 1 0 012 0v7a1 1 0 11-2 0v-7z"
              />
            </svg>
            清空配置
          </button>
        </div>
      ) : (
        <div className="rounded-lg bg-warning/10 px-3 py-2 text-[12px] text-warning">
          尚未配置 API Key,输入后即可使用 AI 功能。
        </div>
      )}

      {/* 修改表单 */}
      <div className="space-y-3">
        <div className="flex flex-col gap-1.5">
          <span className="label-text text-xs">DeepSeek API Key</span>
          <div className="join w-full">
            <input
              type={showKey ? "text" : "password"}
              className="input join-item w-full font-mono text-[13px]"
              placeholder="sk-..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-ghost join-item"
              title={showKey ? "隐藏" : "显示"}
              aria-label={showKey ? "隐藏 Key" : "显示 Key"}
              onClick={() => setShowKey((v) => !v)}
            >
              {showKey ? "隐藏" : "显示"}
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="label-text text-xs">模型</span>
          <select
            className="select w-full"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex w-full gap-2">
        <button
          type="button"
          className="btn btn-primary flex-1"
          disabled={!apiKey.trim()}
          onClick={() => onSave({ apiKey: apiKey.trim(), model })}
        >
          {hasSaved ? "保存修改" : "保存并开始"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          关闭
        </button>
      </div>
    </div>
  );
}
