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

function formatMonth(value: string) {
  if (!value) return "";
  const [y, m] = value.split("-");
  if (!y || !m) return value;
  return `${y}年${m}月`;
}

function range(start: string, end: string) {
  const a = formatMonth(start);
  const b = formatMonth(end);
  if (!a && !b) return "";
  return `${a} - ${b}`;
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

export function ResumeDocument({ data }: { data: ResumeData }) {
  const { profile } = data;
  const extras = EXTRA_FIELDS.filter((f) => profile.extra[f.key]);
  const otherSocials = SOCIAL_FIELDS.filter((f) => f.key !== "website" && hasSocialEntry(profile.social[f.key]));

  return (
    <div className="cv-sheet">
      <header className="cv-header">
        {profile.avatar ? <img className="cv-avatar" src={profile.avatar} alt="" /> : null}
        <div className="cv-user">
          <div className="cv-name">{profile.name || "姓名"}</div>
          <div className="cv-profile-row">
            {profile.phone ? (
              <span>
                <label>电话：</label>
                {profile.phone}
              </span>
            ) : null}
            {profile.email ? (
              <span>
                <label>邮箱：</label>
                {profile.email}
              </span>
            ) : null}
            {profile.city ? (
              <span>
                <label>现居城市：</label>
                {profile.city}
              </span>
            ) : null}
            {profile.status ? (
              <span>
                <label>状态：</label>
                {profile.status}
              </span>
            ) : null}
          </div>
          <div className="cv-profile-row">
            {profile.intention ? (
              <span>
                <label>求职意向：</label>
                {profile.intention}
              </span>
            ) : null}
            {hasSocialEntry(profile.social.website) ? (
              <span>
                <label>个人网站：</label>
                <SocialValue entry={profile.social.website!} linkable />
              </span>
            ) : null}
          </div>
          {profile.targetCity || profile.salaryMin || profile.salaryMax ? (
            <div className="cv-profile-row">
              {profile.targetCity ? (
                <span>
                  <label>意向城市：</label>
                  {profile.targetCity}
                </span>
              ) : null}
              {profile.salaryMin || profile.salaryMax ? (
                <span>
                  <label>期望薪资：</label>
                  {[profile.salaryMin, profile.salaryMax].filter(Boolean).join(" - ")}
                </span>
              ) : null}
            </div>
          ) : null}
          {otherSocials.length ? (
            <div className="cv-profile-row">
              {otherSocials.map((s) => (
                <span key={s.key}>
                  <label>{s.label}：</label>
                  <SocialValue entry={profile.social[s.key]!} linkable={s.linkable} />
                </span>
              ))}
            </div>
          ) : null}
          {extras.length ? (
            <div className="cv-profile-row">
              {extras.map((s) => (
                <span key={s.key}>
                  <label>{s.label}：</label>
                  {profile.extra[s.key]}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {sectionsOf(data)
        .filter((s) => s.kind !== "profile")
        .map((section) => (
          <SectionView key={section.id} section={section} data={data} />
        ))}
    </div>
  );
}

function SectionView({ section, data }: { section: ResumeSection; data: ResumeData }) {
  if (section.kind === "skills") {
    if (!data.skills.some((s) => s.html.replace(/<[^>]+>/g, "").trim())) return null;
    return (
      <section className="cv-section">
        <h2>{section.title}</h2>
        {data.skills.map((s) => (
          <div key={s.id} className="cv-html" dangerouslySetInnerHTML={{ __html: s.html }} />
        ))}
      </section>
    );
  }
  if (section.kind === "works") return <ExpSection title={section.title} items={data.works} />;
  if (section.kind === "edus") return <EduSection title={section.title} items={data.edus} />;
  if (section.kind === "projects") return <ExpSection title={section.title} items={data.projects} />;
  if (section.kind === "orgs") return <ExpSection title={section.title} items={data.orgs ?? []} />;
  if (section.kind === "research") return <ExpSection title={section.title} items={data.research ?? []} />;
  if (section.kind === "portfolio") return <PortfolioSection title={section.title} items={data.portfolio ?? []} />;
  const html = section.html?.replace(/<[^>]+>/g, "").trim();
  if (!html) return null;
  return (
    <section className="cv-section">
      <h2>{section.title}</h2>
      <div className="cv-html" dangerouslySetInnerHTML={{ __html: section.html || "" }} />
    </section>
  );
}

function ExpSection({ title, items }: { title: string; items: ExperienceItem[] }) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2>{title}</h2>
      {items.map((item) => (
        <article key={item.id} className="cv-item">
          <div className="cv-item-row">
            <strong className="cv-item-title">{item.title}</strong>
            <span className="cv-date">
              <i />
              {range(item.start, item.end)}
            </span>
          </div>
          <div className="cv-item-row sub">
            <span>{[item.role, item.department].filter(Boolean).join("  ")}</span>
            <span>{item.city}</span>
          </div>
          <div className="cv-html" dangerouslySetInnerHTML={{ __html: item.html }} />
        </article>
      ))}
    </section>
  );
}

function EduSection({ title, items }: { title: string; items: EducationItem[] }) {
  if (!items.length) return null;
  return (
    <section className="cv-section">
      <h2>{title}</h2>
      {items.map((item) => (
        <article key={item.id} className="cv-item">
          <div className="cv-item-row">
            <strong className="cv-item-title">{item.school}</strong>
            <span className="cv-date">
              <i />
              {range(item.start, item.end)}
            </span>
          </div>
          <div className="cv-item-row sub">
            <span>{[item.major, item.degree, item.studyType].filter(Boolean).join("  ")}</span>
            <span>{item.city}</span>
          </div>
          {item.html ? <div className="cv-html" dangerouslySetInnerHTML={{ __html: item.html }} /> : null}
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
            <strong className="cv-item-title">{item.title}</strong>
          </div>
          {item.url ? (
            <div className="cv-item-row sub">
              <a href={toAbsoluteUrl(item.url)} target="_blank" rel="noopener noreferrer">
                {item.url}
              </a>
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}
