import type { ResumeData, ResumeSection, SectionKind } from "../types";

export interface ResumeImportResult {
  data: ResumeData;
  rawText: string;
  warnings: string[];
  filename: string;
}

export function blankResume(): ResumeData {
  return {
    locale: "zh",
    profile: { name: "", phone: "", email: "", city: "", status: "", targetCity: "", intention: "", salaryMin: "", salaryMax: "", avatar: "", social: {}, extra: {} },
    skills: [], works: [], edus: [], projects: [], orgs: [], research: [], portfolio: [],
    sections: [{ id: "profile", kind: "profile", title: "基本信息" }],
  };
}

export function textToHtml(text: string): string {
  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  return text.split(/\n/).filter((line) => line.trim()).map((line) => `<p>${escape(line.trim())}</p>`).join("");
}

export function htmlToText(html: string): string {
  return html.replace(/<\/(?:p|li|div)>/gi, "\n").replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
}

const headings: [SectionKind, RegExp][] = [
  ["profile", /^(?:基本信息|个人信息|联系方式|个人资料|contact|personal information)$/i],
  ["skills", /^(?:专业技能|技术技能|技能特长|个人技能|技能|技术栈|skills|technical skills)$/i],
  ["works", /^(?:工作经历|工作经验|职业经历|实习经历|work experience|employment|experience)$/i],
  ["edus", /^(?:教育经历|教育背景|学习经历|education)$/i],
  ["projects", /^(?:项目经历|项目经验|个人项目|projects|project experience)$/i],
  ["orgs", /^(?:社团和组织经历|社团经历|组织经历|校园经历|活动经历)$/],
  ["research", /^(?:研究经历|科研经历|research)$/i],
  ["summary", /^(?:个人总结|自我评价|个人简介|职业目标|summary|profile|objective)$/i],
  ["portfolio", /^(?:作品集|作品展示|portfolio)$/i],
];

function headingKind(line: string): SectionKind | undefined {
  const cleaned = line.replace(/^[\s一二三四五六七八九十\d、.．)）(（]+/, "").replace(/[：:]$/, "").trim();
  return headings.find(([, pattern]) => pattern.test(cleaned))?.[0];
}

function dateRange(line: string) {
  const match = line.match(/((?:19|20)\d{2})[年./-](\d{1,2})(?:月)?\s*(?:[-–—~至]|to)+\s*(?:(至今|现在|present|current)|((?:19|20)\d{2})[年./-](\d{1,2})(?:月)?)/i);
  if (!match) return { start: "", end: "", label: line };
  if (Number(match[2]) < 1 || Number(match[2]) > 12 || (!match[3] && (Number(match[5]) < 1 || Number(match[5]) > 12))) return { start: "", end: "", label: line };
  return { start: `${match[1]}-${match[2].padStart(2, "0")}`, end: match[3] ? "至今" : `${match[4]}-${match[5].padStart(2, "0")}`, label: line.replace(match[0], "").trim() };
}

/** Conservative, deterministic parsing. Unmatched text is retained, never invented. */
export function parseResumeText(rawText: string, filename = "导入简历"): ResumeImportResult {
  const text = rawText.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
  const data = blankResume();
  if (/(?:^|\n)(?:Work Experience|Education|Technical Skills)\s*(?:\n|$)/i.test(text) && !/[\u4e00-\u9fff]/.test(text)) data.locale = "en";
  const sections = data.sections!;
  const warnings = ["导入保留文字，不还原原文件排版。请核对姓名、日期、经历分段和模块归属。"];
  const chunks: { kind: SectionKind; title: string; lines: string[] }[] = [];
  let chunk = { kind: "profile" as SectionKind, title: "基本信息", lines: [] as string[] };
  chunks.push(chunk);
  for (const line of text.split("\n")) {
    const kind = headingKind(line.trim());
    if (kind) { chunk = { kind, title: line.trim().replace(/[：:]$/, ""), lines: [] }; chunks.push(chunk); }
    else chunk.lines.push(line);
  }
  let serial = 0;
  const id = () => `import-${++serial}`;
  const addSection = (kind: SectionKind, title: string, html?: string): ResumeSection => {
    const existing = kind !== "custom" && sections.find((section) => section.kind === kind);
    if (existing) return existing;
    const section: ResumeSection = { id: kind === "custom" ? id() : kind, kind, title, ...(html ? { html } : {}) };
    sections.push(section);
    return section;
  };
  for (const group of chunks) {
    const body = group.lines.join("\n").trim();
    if (group.kind === "profile") {
      const remainder: string[] = [];
      for (const rawLine of group.lines) {
        let line = rawLine.trim();
        if (!line) continue;
        const phone = line.match(/(?:\+?86[-\s]*)?1[3-9]\d{9}/);
        const email = line.match(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/);
        if (phone) { data.profile.phone ||= phone[0]; line = line.replace(phone[0], "").replace(/(?:手机|电话|联系方式|phone|mobile)\s*[:：]?/ig, ""); }
        if (email) { data.profile.email ||= email[0]; line = line.replace(email[0], "").replace(/(?:邮箱|电子邮件|email)\s*[:：]?/ig, ""); }
        const fields: [keyof Pick<ResumeData["profile"], "name" | "city" | "intention" | "targetCity" | "status">, RegExp][] = [
          ["name", /^(?:姓名|name)\s*[:：]\s*(.+)$/i], ["city", /^(?:现居地|居住地|所在城市|城市|city)\s*[:：]\s*(.+)$/i],
          ["intention", /^(?:求职意向|意向岗位|目标职位|职位|target role)\s*[:：]\s*(.+)$/i], ["targetCity", /^(?:意向城市|期望城市)\s*[:：]\s*(.+)$/], ["status", /^(?:求职状态|当前状态)\s*[:：]\s*(.+)$/],
        ];
        let handled = false;
        for (const [key, pattern] of fields) { const match = line.match(pattern); if (match) { data.profile[key] = match[1].trim(); handled = true; break; } }
        line = line.replace(/^[\s|｜·,，;；]+|[\s|｜·,，;；]+$/g, "");
        if (!handled && !data.profile.name && /^(?:[\u4e00-\u9fff]{2,4}|[A-Za-z]+(?:\s+[A-Za-z]+){1,3})$/.test(line) && !/简历|求职|resume/i.test(line)) { data.profile.name = line; handled = true; }
        if (!handled && line && !/^(?:个人简历|简历|resume|curriculum vitae)$/i.test(line)) remainder.push(line);
      }
      if (remainder.length) addSection("custom", "其他内容", textToHtml(remainder.join("\n")));
      continue;
    }
    const section = addSection(group.kind, group.title);
    if (!body) continue;
    if (group.kind === "skills") { data.skills.push({ id: id(), html: textToHtml(body) }); continue; }
    if (group.kind === "summary") { section.html = (section.html || "") + textToHtml(body); continue; }
    if (group.kind === "portfolio") {
      for (const line of group.lines.filter((v) => v.trim())) {
        const url = line.match(/https?:\/\/[^\s<>]+/)?.[0] ?? "";
        data.portfolio!.push({ id: id(), title: line.replace(url, "").trim() || url, url });
      }
      continue;
    }
    const blocks: string[][] = [];
    let lines: string[] = [];
    for (const line of group.lines) {
      const isHeader = Boolean(dateRange(line).start) && !/^[•\-*]/.test(line.trim());
      if (isHeader && lines.length && (lines.length > 2 || lines.some((value) => dateRange(value).start))) { blocks.push(lines); lines = []; }
      if (line.trim()) lines.push(line.trim());
    }
    if (lines.length) blocks.push(lines);
    for (const block of blocks) {
      const dateLine = block.find((line) => dateRange(line).start);
      const range = dateRange(dateLine || block[0]);
      if (dateLine !== block[0]) range.label = block[0];
      const parts = range.label.split(/\s*[|｜\t]\s*/).filter(Boolean);
      // Header and date are represented in structured fields; keep the remaining
      // description as editable body instead of duplicating the header in PDF.
      const extraHeader = parts.slice(group.kind === "edus" ? 3 : 2).join(" | ");
      const description = [extraHeader, ...block.filter((line, index) => index !== 0 && line !== dateLine)].filter(Boolean).join("\n");
      if (group.kind === "edus") {
        data.edus.push({ id: id(), school: parts[0] || "待核对学校", major: parts[1] || "", degree: parts[2] || "", studyType: "", college: "", city: "", start: range.start, end: range.end, html: textToHtml(description) });
      } else if (["works", "projects", "orgs", "research"].includes(group.kind)) {
        const key = group.kind as "works" | "projects" | "orgs" | "research";
        data[key]!.push({ id: id(), title: parts[0] || "待核对名称", role: parts[1] || "", department: "", city: "", start: range.start, end: range.end, html: textToHtml(description) });
      } else { section.html = (section.html || "") + textToHtml(body); }
    }
  }
  if (!data.profile.name) warnings.push("未能可靠识别姓名，请手动填写。");
  if (sections.some((section) => section.kind === "custom")) warnings.push("未归类文字已保留在“其他内容”模块，可编辑或重新归类。");
  if (sections.length === 1 || !sections.some((section) => ["works", "edus", "projects"].includes(section.kind))) warnings.push("未识别到常见经历标题，可在原文中补充“工作经历／教育经历／项目经历”后重新解析。");
  return { data, rawText: text, warnings, filename };
}
