import type { ExtraKey, ResumeData, SocialKey } from "../types";

export type ResumeLocale = "zh" | "en";

const PROFILE_LABELS: Record<ResumeLocale, Record<string, string>> = {
  zh: {
    phone: "电话",
    email: "邮箱",
    city: "现居城市",
    status: "状态",
    intention: "求职意向",
    website: "个人网站",
    targetCity: "意向城市",
    salary: "期望薪资",
    name: "姓名",
  },
  en: {
    phone: "Phone",
    email: "Email",
    city: "Location",
    status: "Status",
    intention: "Objective",
    website: "Website",
    targetCity: "Target City",
    salary: "Expected Salary",
    name: "Name",
  },
};

const SOCIAL_LABELS: Record<ResumeLocale, Partial<Record<SocialKey, string>>> = {
  zh: {
    website: "个人网站",
    wechat: "微信",
    linkedin: "LinkedIn",
    github: "GitHub",
    gitee: "Gitee",
    juejin: "掘金",
    csdn: "CSDN",
    cnblogs: "博客园",
  },
  en: {
    website: "Website",
    wechat: "WeChat",
    linkedin: "LinkedIn",
    github: "GitHub",
    gitee: "Gitee",
    juejin: "Juejin",
    csdn: "CSDN",
    cnblogs: "CNBlogs",
  },
};

const EXTRA_LABELS: Record<ResumeLocale, Partial<Record<ExtraKey, string>>> = {
  zh: {
    gender: "性别",
    height: "身高",
    weight: "体重",
    ethnicity: "民族",
    hometown: "籍贯",
    politics: "政治面貌",
    marital: "婚姻状况",
    birthday: "年龄或生日",
    zodiac: "星座",
    mbti: "MBTI",
  },
  en: {
    gender: "Gender",
    height: "Height",
    weight: "Weight",
    ethnicity: "Ethnicity",
    hometown: "Hometown",
    politics: "Political Status",
    marital: "Marital Status",
    birthday: "Birthday",
    zodiac: "Zodiac",
    mbti: "MBTI",
  },
};

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function resolveLocale(data: ResumeData): ResumeLocale {
  return data.locale === "en" ? "en" : "zh";
}

export function profileLabel(locale: ResumeLocale, key: string): string {
  return PROFILE_LABELS[locale][key] ?? key;
}

export function socialLabel(locale: ResumeLocale, key: SocialKey): string {
  return SOCIAL_LABELS[locale][key] ?? key;
}

export function extraLabel(locale: ResumeLocale, key: ExtraKey): string {
  return EXTRA_LABELS[locale][key] ?? key;
}

export function labelSeparator(locale: ResumeLocale): string {
  return locale === "en" ? ": " : "：";
}

export function formatMonth(value: string, locale: ResumeLocale): string {
  if (!value) return "";
  const [y, m] = value.split("-");
  if (!y || !m) return value;
  if (locale === "en") {
    const month = EN_MONTHS[Math.max(0, Math.min(11, Number(m) - 1))];
    return `${month} ${y}`;
  }
  return `${y}年${m}月`;
}

export function formatRange(start: string, end: string, locale: ResumeLocale): string {
  const a = formatMonth(start, locale);
  const b = formatMonth(end, locale);
  if (!a && !b) return "";
  return `${a} - ${b}`;
}

export function formatDateLabel(start: string, end: string, locale: ResumeLocale): string {
  const text = formatRange(start, end, locale);
  return text ? `• ${text}` : "";
}
