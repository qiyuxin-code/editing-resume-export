/** AI 设置:API key + 模型选择,存 localStorage */

export interface AISettings {
  apiKey: string;
  model: string;
}

const KEY = "resume-ai-settings-v1";

export const MODEL_OPTIONS = [
  { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash(快速)" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro(更强)" },
] as const;

export function loadSettings(): AISettings | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AISettings>;
    if (typeof parsed.apiKey !== "string" || !parsed.apiKey.trim()) return null;
    return {
      apiKey: parsed.apiKey.trim(),
      model: MODEL_OPTIONS.some((m) => m.id === parsed.model) ? (parsed.model as string) : MODEL_OPTIONS[0].id,
    };
  } catch {
    return null;
  }
}

export function saveSettings(settings: AISettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}

export function clearSettings(): void {
  localStorage.removeItem(KEY);
}
