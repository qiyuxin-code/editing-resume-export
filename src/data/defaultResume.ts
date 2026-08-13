import type { ResumeData } from "../types";
import { EXAMPLE_RESUME } from "./exampleResume";

type LocalResumeModule = {
  DEFAULT_RESUME: ResumeData;
  LABEL?: string;
};

const localModules = import.meta.glob<LocalResumeModule>("./localResume*.ts", {
  eager: true,
});

export type LocalResumeEntry = {
  id: string;
  label: string;
  data: ResumeData;
};

function idFromPath(path: string) {
  return path.replace(/^\.\//, "").replace(/\.ts$/, "");
}

function labelFrom(id: string, mod: LocalResumeModule) {
  if (mod.LABEL?.trim()) return mod.LABEL.trim();
  const intention = mod.DEFAULT_RESUME.profile.intention?.trim();
  if (intention) return intention;
  if (id === "localResume") return "默认";
  return id.replace(/^localResume/, "") || "默认";
}

export const LOCAL_RESUME_LIST: LocalResumeEntry[] = Object.entries(localModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, mod]) => {
    const id = idFromPath(path);
    return { id, label: labelFrom(id, mod), data: mod.DEFAULT_RESUME };
  });

export function resumeById(id: string): ResumeData | undefined {
  return LOCAL_RESUME_LIST.find((entry) => entry.id === id)?.data;
}

export const DEFAULT_VARIANT_ID = LOCAL_RESUME_LIST[0]?.id ?? "example";
export const DEFAULT_RESUME: ResumeData = LOCAL_RESUME_LIST[0]?.data ?? EXAMPLE_RESUME;
