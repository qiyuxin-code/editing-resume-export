import type { ReactNode } from "react";
import {
  extraLabel,
  formatDateLabel,
  labelSeparator,
  profileLabel,
  resolveLocale,
  socialLabel,
  type ResumeLocale,
} from "../lib/locale";
import {
  EXTRA_FIELDS,
  SOCIAL_FIELDS,
  hasSocialEntry,
  sectionsOf,
  socialHref,
  toAbsoluteUrl,
  type ExperienceItem,
  type EducationItem,
  type PortfolioItem,
  type ResumeData,
  type ResumeSection,
  type SocialEntry,
} from "../types";

function htmlWithTextBullets(html: string) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  if (!root) return html;
  root.querySelectorAll("ul > li").forEach((li) => {
    const first = li.firstChild;
    if (first?.nodeType === Node.TEXT_NODE && (first.textContent || "").trimStart().startsWith("•")) return;
    if ((li.textContent || "").trimStart().startsWith("•")) return;
    li.insertBefore(doc.createTextNode("• "), li.firstChild);
  });
  return root.innerHTML;
}

function CvHtml({ html, fieldPath }: { html: string; fieldPath?: string }) {
  return (
    <div
      className="cv-html"
      data-field-path={fieldPath}
      dangerouslySetInnerHTML={{ __html: htmlWithTextBullets(html) }}
    />
  );
}

function metaFieldPath(key: string) {
  if (key === "salary") return "profile.salaryMin";
  if (key === "website") return "profile.social.website.text";
  if (SOCIAL_FIELDS.some((s) => s.key === key)) return `profile.social.${key}.text`;
  if (EXTRA_FIELDS.some((s) => s.key === key)) return `profile.extra.${key}`;
  return `profile.${key}`;
}

function SocialValue({ entry, linkable }: { entry: SocialEntry; linkable?: boolean }) {
  const href = socialHref(entry, linkable);
  const display = entry.text.trim() || href || "";
  if (!display) return null;
  if (!href) return <>{display}</>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {display}
    </a>
  );
}

function profileMetaItems(profile: ResumeData["profile"], locale: ResumeLocale) {
  const salary = [profile.salaryMin, profile.salaryMax].filter(Boolean).join(" - ");
  const items: { key: string; label: string; value: ReactNode }[] = [];
  const push = (key: string, label: string, value: ReactNode) => {
    if (value) items.push({ key, label, value });
  };

  push("phone", profileLabel(locale, "phone"), profile.phone);
  push("email", profileLabel(locale, "email"), profile.email);
  push("city", profileLabel(locale, "city"), profile.city);
  push("status", profileLabel(locale, "status"), profile.status);
  push("intention", profileLabel(locale, "intention"), profile.intention);
  if (hasSocialEntry(profile.social.website)) {
    push("website", profileLabel(locale, "website"), <SocialValue entry={profile.social.website!} linkable />);
  }
  push("targetCity", profileLabel(locale, "targetCity"), profile.targetCity);
  push("salary", profileLabel(locale, "salary"), salary);
  for (const s of SOCIAL_FIELDS) {
    if (s.key === "website" || !hasSocialEntry(profile.social[s.key])) continue;
    push(s.key, socialLabel(locale, s.key), <SocialValue entry={profile.social[s.key]!} linkable={s.linkable} />);
  }
  for (const s of EXTRA_FIELDS) {
    push(s.key, extraLabel(locale, s.key), profile.extra[s.key]);
  }
  return items;
}

export function ResumeDocument({ data }: { data: ResumeData }) {
  const locale = resolveLocale(data);
  const { profile } = data;
  const meta = profileMetaItems(profile, locale);
  const sep = labelSeparator(locale);

  return (
    <div className="cv-sheet">
      <header className="cv-header">
        {profile.avatar ? (
          <img className="cv-avatar" src={profile.avatar} alt="" data-field-path="profile.avatar" />
        ) : null}
        <div className="cv-user">
          <div className="cv-name" data-field-path="profile.name">
            {profile.name || profileLabel(locale, "name")}
          </div>
          {meta.length ? (
            <div className="cv-profile-row">
              {meta.map((item) => (
                <span key={item.key} data-field-path={metaFieldPath(item.key)}>
                  <label>{item.label}{sep}</label>
                  {item.value}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {sectionsOf(data)
        .filter((s) => s.kind !== "profile")
        .map((section) => (
          <SectionView key={section.id} section={section} data={data} locale={locale} />
        ))}
    </div>
  );
}

function SectionView({
  section,
  data,
  locale,
}: {
  section: ResumeSection;
  data: ResumeData;
  locale: ResumeLocale;
}) {
  if (section.kind === "skills") {
    if (!data.skills.some((s) => s.html.replace(/<[^>]+>/g, "").trim())) return null;
    return (
      <section className="cv-section">
        <h2>{section.title}</h2>
        {data.skills.map((s, i) => (
          <CvHtml key={s.id} html={s.html} fieldPath={`skills.${i}.html`} />
        ))}
      </section>
    );
  }
  if (section.kind === "works") {
    return <ExpSection title={section.title} items={data.works} collection="works" locale={locale} />;
  }
  if (section.kind === "edus") return <EduSection title={section.title} items={data.edus} locale={locale} />;
  if (section.kind === "projects") {
    return <ExpSection title={section.title} items={data.projects} collection="projects" locale={locale} />;
  }
  if (section.kind === "orgs") {
    return <ExpSection title={section.title} items={data.orgs ?? []} collection="orgs" locale={locale} />;
  }
  if (section.kind === "research") {
    return <ExpSection title={section.title} items={data.research ?? []} collection="research" locale={locale} />;
  }
  if (section.kind === "portfolio") return <PortfolioSection title={section.title} items={data.portfolio ?? []} />;
  const html = section.html?.replace(/<[^>]+>/g, "").trim();
  if (!html) return null;
  return (
    <section className="cv-section">
      <h2>{section.title}</h2>
      <CvHtml html={section.html || ""} fieldPath={`sections.${section.id}.html`} />
    </section>
  );
}

function ExpSection({
  title,
  items,
  collection,
  locale,
}: {
  title: string;
  items: ExperienceItem[];
  collection: "works" | "projects" | "orgs" | "research";
  locale: ResumeLocale;
}) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2>{title}</h2>
      {items.map((item) => (
        <article key={item.id} className="cv-item">
          <div className="cv-item-row">
            <strong className="cv-item-title" data-field-path={`${collection}.${item.id}.title`}>
              {item.title}
            </strong>
            <span className="cv-date" data-field-path={`${collection}.${item.id}.start`}>
              {formatDateLabel(item.start, item.end, locale)}
            </span>
          </div>
          <div className="cv-item-row sub">
            <span data-field-path={`${collection}.${item.id}.role`}>
              {[item.role, item.department].filter(Boolean).join("  ")}
            </span>
            <span data-field-path={`${collection}.${item.id}.city`}>{item.city}</span>
          </div>
          <CvHtml html={item.html} fieldPath={`${collection}.${item.id}.html`} />
        </article>
      ))}
    </section>
  );
}

function EduSection({
  title,
  items,
  locale,
}: {
  title: string;
  items: EducationItem[];
  locale: ResumeLocale;
}) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2>{title}</h2>
      {items.map((item) => (
        <article key={item.id} className="cv-item">
          <div className="cv-item-row">
            <strong className="cv-item-title" data-field-path={`edus.${item.id}.school`}>
              {item.school}
            </strong>
            <span className="cv-date" data-field-path={`edus.${item.id}.start`}>
              {formatDateLabel(item.start, item.end, locale)}
            </span>
          </div>
          <div className="cv-item-row sub">
            <span data-field-path={`edus.${item.id}.major`}>
              {[item.major, item.degree, item.studyType].filter(Boolean).join("  ")}
            </span>
            <span data-field-path={`edus.${item.id}.city`}>{item.city}</span>
          </div>
          {item.html ? <CvHtml html={item.html} fieldPath={`edus.${item.id}.html`} /> : null}
        </article>
      ))}
    </section>
  );
}

function PortfolioSection({ title, items }: { title: string; items: PortfolioItem[] }) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2>{title}</h2>
      {items.map((item) => (
        <article key={item.id} className="cv-item">
          <div className="cv-item-row">
            <strong className="cv-item-title" data-field-path={`portfolio.${item.id}.title`}>
              {item.title}
            </strong>
          </div>
          {item.url ? (
            <div className="cv-item-row sub">
              <a
                href={toAbsoluteUrl(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                data-field-path={`portfolio.${item.id}.url`}
              >
                {item.url}
              </a>
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}
