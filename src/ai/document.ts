import type { ResumeData } from "../types";
import type { DocumentField } from "./types";

/**
 * 收集整份简历的所有非空文本字段,用于整文档翻译/纠错。
 * 返回 [{ path, label, value }];value 非空(含 HTML)。
 */
export function collectDocumentFields(data: ResumeData): DocumentField[] {
  const out: DocumentField[] = [];
  const p = data.profile;

  const push = (path: string, label: string, value: string | undefined) => {
    if (value !== undefined && value.trim() !== "") out.push({ path, label, value });
  };

  // 基本信息
  push("profile.name", "姓名", p.name);
  push("profile.intention", "期望职位", p.intention);
  push("profile.city", "现居城市", p.city);
  push("profile.targetCity", "意向城市", p.targetCity);
  push("profile.email", "邮箱", p.email);
  push("profile.phone", "电话", p.phone);

  // 技能
  data.skills.forEach((s, i) => push(`skills.${i}.html`, `专业技能`, s.html));

  // 各经历模块
  const expModules: { key: "works" | "edus" | "projects" | "orgs" | "research"; label: string }[] = [
    { key: "works", label: "工作经历" },
    { key: "edus", label: "教育经历" },
    { key: "projects", label: "项目经历" },
    { key: "orgs", label: "社团和组织经历" },
    { key: "research", label: "研究经历" },
  ];
  for (const m of expModules) {
    const items = data[m.key] ?? [];
    items.forEach((item, idx) => {
      const n = idx + 1;
      push(`${m.key}.${item.id}.title`, `${m.label} ${n} · 名称`, (item as { title?: string }).title);
      push(`${m.key}.${item.id}.role`, `${m.label} ${n} · 角色`, (item as { role?: string }).role);
      push(`${m.key}.${item.id}.html`, `${m.label} ${n} · 描述`, (item as { html?: string }).html);
    });
  }

  // 作品集
  (data.portfolio ?? []).forEach((item, idx) => {
    push(`portfolio.${item.id}.title`, `作品集 ${idx + 1} · 名称`, item.title);
  });

  // 个人总结/自定义模块
  (data.sections ?? []).forEach((s) => {
    if (s.kind === "summary" || s.kind === "custom") {
      push(`sections.${s.id}.html`, s.title, s.html);
    }
  });

  return out;
}
