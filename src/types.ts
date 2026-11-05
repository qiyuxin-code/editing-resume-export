export type SocialKey =
  | "website"
  | "wechat"
  | "linkedin"
  | "github"
  | "gitee"
  | "juejin"
  | "csdn"
  | "cnblogs";

export interface SocialEntry {
  text: string;
  url?: string;
}
export type ExtraKey =
  | "gender"
  | "height"
  | "weight"
  | "ethnicity"
  | "hometown"
  | "politics"
  | "marital"
  | "birthday"
  | "zodiac"
  | "mbti";

export interface Profile {
  name: string;
  phone: string;
  email: string;
  city: string;
  status: string;
  targetCity: string;
  intention: string;
  salaryMin: string;
  salaryMax: string;
  avatar: string;
  social: Partial<Record<SocialKey, SocialEntry>>;
  extra: Partial<Record<ExtraKey, string>>;
}

export interface SkillBlock {
  id: string;
  html: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  role: string;
  department: string;
  city: string;
  start: string;
  end: string;
  html: string;
}

export interface EducationItem {
  id: string;
  school: string;
  major: string;
  degree: string;
  studyType: string;
  college: string;
  city: string;
  start: string;
  end: string;
  html: string;
}

export interface ResumeData {
  /** 预览/导出文案语言；英文简历设为 en */
  locale?: "zh" | "en";
  profile: Profile;
  skills: SkillBlock[];
  works: ExperienceItem[];
  edus: EducationItem[];
  projects: ExperienceItem[];
  orgs?: ExperienceItem[];
  research?: ExperienceItem[];
  portfolio?: PortfolioItem[];
  sections?: ResumeSection[];
  /** Removed modules retain their title and content for later restoration. */
  hiddenSections?: ResumeSection[];
}

export type SectionKind =
  | "profile"
  | "skills"
  | "works"
  | "edus"
  | "projects"
  | "orgs"
  | "research"
  | "summary"
  | "portfolio"
  | "custom";

export interface PortfolioItem {
  id: string;
  title: string;
  url: string;
}

export interface ResumeSection {
  id: string;
  kind: SectionKind;
  title: string;
  html?: string;
}

export const DEFAULT_SECTIONS: ResumeSection[] = [
  { id: "profile", kind: "profile", title: "基本信息" },
  { id: "skills", kind: "skills", title: "专业技能" },
  { id: "works", kind: "works", title: "工作经历" },
  { id: "edus", kind: "edus", title: "教育经历" },
  { id: "projects", kind: "projects", title: "项目经历" },
];

export function cloneDefaultSections(): ResumeSection[] {
  return DEFAULT_SECTIONS.map((s) => ({ ...s }));
}

export function sectionsOf(data: ResumeData): ResumeSection[] {
  const list = data.sections?.length ? data.sections : cloneDefaultSections();
  const profile = list.filter((s) => s.kind === "profile");
  const rest = list.filter((s) => s.kind !== "profile");
  return [...profile, ...rest];
}

export const MODULE_CATALOG: { kind: Exclude<SectionKind, "custom">; title: string; required?: boolean }[] = [
  { kind: "profile", title: "基本信息", required: true },
  { kind: "skills", title: "专业技能" },
  { kind: "works", title: "工作经历" },
  { kind: "edus", title: "教育经历" },
  { kind: "projects", title: "项目经历" },
  { kind: "orgs", title: "社团和组织经历" },
  { kind: "research", title: "研究经历" },
  { kind: "summary", title: "个人总结" },
  { kind: "portfolio", title: "作品集" },
];

export const SOCIAL_FIELDS: {
  key: SocialKey;
  label: string;
  linkable?: boolean;
  textPlaceholder?: string;
  urlPlaceholder?: string;
}[] = [
  { key: "website", label: "个人网站", linkable: true, textPlaceholder: "展示文案或网址", urlPlaceholder: "https://example.com" },
  { key: "wechat", label: "微信", textPlaceholder: "微信号" },
  { key: "linkedin", label: "LinkedIn", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://linkedin.com/in/..." },
  { key: "github", label: "GitHub", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://github.com/..." },
  { key: "gitee", label: "Gitee", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://gitee.com/..." },
  { key: "juejin", label: "掘金", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://juejin.cn/user/..." },
  { key: "csdn", label: "CSDN", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://blog.csdn.net/..." },
  { key: "cnblogs", label: "博客园", linkable: true, textPlaceholder: "用户名或主页", urlPlaceholder: "https://www.cnblogs.com/..." },
];

export function emptySocialEntry(): SocialEntry {
  return { text: "" };
}

export function hasSocialEntry(entry: SocialEntry | undefined): boolean {
  return Boolean(entry && (entry.text.trim() || entry.url?.trim()));
}

export function toAbsoluteUrl(value: string): string {
  const t = value.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

export function socialHref(entry: SocialEntry | undefined, linkable?: boolean): string | undefined {
  if (!entry || !linkable) return undefined;
  const raw = entry.url?.trim();
  if (!raw) return undefined;
  return toAbsoluteUrl(raw);
}

export function normalizeSocial(
  raw: Partial<Record<SocialKey, string | SocialEntry>> | undefined,
): Partial<Record<SocialKey, SocialEntry>> {
  if (!raw) return {};
  const out: Partial<Record<SocialKey, SocialEntry>> = {};
  for (const key of Object.keys(raw) as SocialKey[]) {
    const v = raw[key];
    if (typeof v === "string") out[key] = { text: v };
    else if (v && typeof v === "object") out[key] = { text: v.text ?? "", url: v.url };
  }
  return out;
}

export const EXTRA_FIELDS: { key: ExtraKey; label: string }[] = [
  { key: "gender", label: "性别" },
  { key: "height", label: "身高" },
  { key: "weight", label: "体重" },
  { key: "ethnicity", label: "民族" },
  { key: "hometown", label: "籍贯" },
  { key: "politics", label: "政治面貌" },
  { key: "marital", label: "婚姻状况" },
  { key: "birthday", label: "年龄或生日" },
  { key: "zodiac", label: "星座" },
  { key: "mbti", label: "MBTI" },
];

export const STATUS_OPTIONS = [
  "在职",
  "离职",
  "应届生",
  "在职，正在找工作",
  "待业",
  "在读",
  "应届毕业生",
  "离职，随时到岗",
  "在校生",
  "随时到岗",
  "正在找工作",
  "求职中",
  "实习中",
  "在职，考虑机会",
  "在职，月内到岗",
];

export const DEGREE_OPTIONS = ["中专", "高中", "大专", "本科", "硕士", "博士", "MBA"];
export const STUDY_TYPE_OPTIONS = ["全日制", "非全日制", "交换/交流"];

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function emptyWork(): ExperienceItem {
  return {
    id: uid(),
    title: "",
    role: "",
    department: "",
    city: "",
    start: "",
    end: "",
    html: "<ul><li></li></ul>",
  };
}

export function emptyPortfolio(): PortfolioItem {
  return { id: uid(), title: "", url: "" };
}

export function emptyProject(): ExperienceItem {
  return emptyWork();
}

export function emptyEdu(): EducationItem {
  return {
    id: uid(),
    school: "",
    major: "",
    degree: "本科",
    studyType: "全日制",
    college: "",
    city: "",
    start: "",
    end: "",
    html: "",
  };
}
