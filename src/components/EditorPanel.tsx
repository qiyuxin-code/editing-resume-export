import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  DEGREE_OPTIONS,
  EXTRA_FIELDS,
  MODULE_CATALOG,
  SOCIAL_FIELDS,
  STATUS_OPTIONS,
  STUDY_TYPE_OPTIONS,
  emptyEdu,
  emptyPortfolio,
  emptyProject,
  emptyWork,
  emptySocialEntry,
  sectionsOf,
  type EducationItem,
  type ExperienceItem,
  type ResumeData,
  type ResumeSection,
  type SectionKind,
  type SocialEntry,
  type SocialKey,
} from "../types";
import { grid2Class } from "../ui";
import { moveItem } from "../lib/reorder";
import { AddRowButton, Field, FileInput, MonthInput, Popover, Select, TextInput } from "./Field";
import { IconButton } from "./IconButton";
import { ItemShell, ModuleShell, SortGhostCard, isSortInteractive, type SortGhost } from "./ModuleShell";
import { RichText } from "./RichText";
import { expandTargetsForPath, scrollEditorToField } from "../lib/focusField";

const SALARY = [...Array.from({ length: 99 }, (_, i) => `${i + 1}k`), "100k以上"];

interface Props {
  data: ResumeData;
  onChange: (patch: (prev: ResumeData) => ResumeData) => void;
  /** 预览区点击时传入,展开对应模块并滚动定位 */
  focusTarget?: { path: string; seq: number };
}

function monthRange(start: string, end: string) {
  return [start, end].filter(Boolean).join(" – ");
}

function indexFromAttr(attr: string, y: number) {
  const nodes = [...document.querySelectorAll<HTMLElement>(`[${attr}]`)];
  if (!nodes.length) return 0;
  for (let i = 0; i < nodes.length; i++) {
    const rect = nodes[i].getBoundingClientRect();
    if (y < rect.top + rect.height / 2) return i;
  }
  return nodes.length - 1;
}

type ItemKey = "works" | "edus" | "projects" | "orgs" | "research" | "portfolio";

const DRAG_THRESHOLD = 6;

export function EditorPanel({ data, onChange, focusTarget }: Props) {
  const sections = sectionsOf(data);
  const [closedModules, setClosedModules] = useState<Record<string, boolean>>({});
  const [closedItems, setClosedItems] = useState<Record<string, boolean>>({});
  const [ghost, setGhost] = useState<SortGhost | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const drag = useRef<{
    type: "module" | "item";
    id: string;
    grabX: number;
    grabY: number;
    key?: ItemKey;
  } | null>(null);
  const pending = useRef<{
    type: "module" | "item";
    id: string;
    grabX: number;
    grabY: number;
    startX: number;
    startY: number;
    title: string;
    rect: DOMRect;
    key?: ItemKey;
    toggle: () => void;
    moved: boolean;
    locked?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!focusTarget) return;
    const { path } = focusTarget;
    const { sectionId, itemId } = expandTargetsForPath(path);
    if (sectionId) {
      setClosedModules((prev) => (prev[sectionId] ? { ...prev, [sectionId]: false } : prev));
    }
    if (itemId) {
      setClosedItems((prev) => (prev[itemId] ? { ...prev, [itemId]: false } : prev));
    }
    const t = window.setTimeout(() => scrollEditorToField(path), 50);
    return () => window.clearTimeout(t);
  }, [focusTarget]);

  useEffect(() => {
    function move(e: PointerEvent) {
      const p = pending.current;
      if (p && !p.moved) {
        if (p.locked) return;
        if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) < DRAG_THRESHOLD) return;
        p.moved = true;
        drag.current = { type: p.type, id: p.id, grabX: p.grabX, grabY: p.grabY, key: p.key };
        setGhost({ id: p.id, x: p.rect.left, y: p.rect.top, w: p.rect.width, h: p.rect.height, title: p.title });
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
      }
      const d = drag.current;
      if (!d) return;
      setGhost((prev) =>
        prev ? { ...prev, x: e.clientX - d.grabX, y: e.clientY - d.grabY } : prev,
      );
      if (d.type === "module") {
        const to = indexFromAttr("data-module-sortable", e.clientY);
        onChange((prev) => {
          const list = sectionsOf(prev);
          const profile = list.filter((s) => s.kind === "profile");
          const rest = list.filter((s) => s.kind !== "profile");
          const from = rest.findIndex((s) => s.id === d.id);
          if (from < 0 || from === to) return prev;
          return { ...prev, sections: [...profile, ...moveItem(rest, from, to)] };
        });
      } else if (d.key) {
        const key = d.key;
        const to = indexFromAttr(`data-item-group="${key}"][data-item-id`, e.clientY);
        onChange((prev) => {
          const list = [...(prev[key] ?? [])];
          const from = list.findIndex((item) => item.id === d.id);
          if (from < 0 || from === to) return prev;
          return { ...prev, [key]: moveItem(list, from, to) };
        });
      }
    }
    function up() {
      const p = pending.current;
      if (p && !p.moved) p.toggle();
      pending.current = null;
      drag.current = null;
      setGhost(null);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [onChange]);

  function startModuleDrag(e: ReactPointerEvent<HTMLElement>, section: ResumeSection, locked: boolean) {
    if (isSortInteractive(e.target)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pending.current = {
      type: "module",
      id: section.id,
      grabX: e.clientX - rect.left,
      grabY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
      title: section.title,
      rect,
      moved: false,
      locked,
      toggle: () => toggleModule(section.id),
    };
  }

  function startItemDrag(e: ReactPointerEvent<HTMLElement>, key: ItemKey, id: string, title: string) {
    if (isSortInteractive(e.target)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pending.current = {
      type: "item",
      id,
      key,
      grabX: e.clientX - rect.left,
      grabY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
      title,
      rect,
      moved: false,
      toggle: () => toggleItem(id),
    };
  }

  const toggleModule = (id: string) => setClosedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleItem = (id: string) => setClosedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  const patchSection = (id: string, patch: Partial<ResumeSection>) =>
    onChange((prev) => ({
      ...prev,
      sections: sectionsOf(prev).map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  function addCatalogModule(kind: Exclude<SectionKind, "custom">) {
    const meta = MODULE_CATALOG.find((m) => m.kind === kind);
    if (!meta) return;
    onChange((prev) => {
      const list = sectionsOf(prev);
      if (list.some((s) => s.kind === kind)) return prev;
      const section: ResumeSection = prev.hiddenSections?.find((s) => s.kind === kind) ?? { id: kind, kind, title: meta.title };
      if (kind === "summary" && !section.html) section.html = "<p></p>";
      return {
        ...prev,
        orgs: kind === "orgs" && !prev.orgs?.length ? [emptyWork()] : prev.orgs,
        research: kind === "research" && !prev.research?.length ? [emptyWork()] : prev.research,
        portfolio: kind === "portfolio" && !prev.portfolio?.length ? [emptyPortfolio()] : prev.portfolio,
        sections: [...list, section],
        hiddenSections: prev.hiddenSections?.filter((s) => s.id !== section.id),
      };
    });
  }

  function removeCatalogModule(kind: SectionKind) {
    if (kind === "profile") return;
    const section = sections.find((s) => s.kind === kind);
    if (section) removeSection(section.id);
  }

  function removeSection(id: string) {
    onChange((prev) => {
      const section = sectionsOf(prev).find((s) => s.id === id);
      if (!section || section.kind === "profile") return prev;
      return { ...prev, sections: sectionsOf(prev).filter((s) => s.id !== id), hiddenSections: [...(prev.hiddenSections ?? []).filter((s) => s.id !== id), section] };
    });
  }

  function restoreSection(id: string) {
    onChange((prev) => {
      const section = prev.hiddenSections?.find((s) => s.id === id);
      if (!section) return prev;
      return { ...prev, sections: [...sectionsOf(prev), section], hiddenSections: prev.hiddenSections?.filter((s) => s.id !== id) };
    });
  }

  const itemUi = {
    closedItems,
    startItemDrag,
    draggingId: ghost?.id,
  };
  const presentKinds = new Set(sections.map((s) => s.kind));

  return (
    <div className="p-4 pb-10">
      <Popover
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        className="mb-3"
        trigger={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setPickerOpen((v) => !v)}>
            模块
          </button>
        }
      >
        <div className="dropdown-content card card-border bg-base-100 z-30 w-72 shadow-lg">
          <div className="card-body grid gap-2 p-2">
          {MODULE_CATALOG.map((m) => {
            const on = presentKinds.has(m.kind);
            return (
                <div key={m.kind} className="card card-border bg-base-100">
                  <div className="card-body flex-row items-center justify-between gap-2 p-2">
                    <span className={`min-w-0 truncate ${on ? "font-bold" : "opacity-60"}`}>{m.title}</span>
                  {m.required ? null : on ? (
                    <IconButton label="删除模块" onClick={() => removeCatalogModule(m.kind)} />
                  ) : (
                    <IconButton label="添加模块" icon="plus" onClick={() => addCatalogModule(m.kind)} />
                  )}
                </div>
                </div>
            );
          })}
          {data.hiddenSections?.length ? <div className="px-2 text-xs opacity-60">已移除的模块</div> : null}
          {data.hiddenSections?.map((section) => <button key={section.id} className="btn btn-ghost btn-sm justify-start" onClick={() => restoreSection(section.id)}>恢复：{section.title || "未命名模块"}</button>)}
          </div>
        </div>
      </Popover>
      {sections.map((section) => (
        <ModuleShell
          key={section.id}
          id={section.id}
          title={section.title}
          summary={sectionSummary(section, data)}
          open={!closedModules[section.id]}
          onTitleChange={(title) => patchSection(section.id, { title })}
          onDelete={
            section.kind === "profile"
              ? undefined
              : () => removeSection(section.id)
          }
          dragging={ghost?.id === section.id}
          sortable={section.kind !== "profile"}
          onSortPointerDown={(e) => startModuleDrag(e, section, section.kind === "profile")}
        >
          {sectionBody(section, data, onChange, itemUi)}
        </ModuleShell>
      ))}
      {ghost ? <SortGhostCard ghost={ghost} /> : null}
    </div>
  );
}

function sectionSummary(section: ResumeSection, data: ResumeData) {
  if (section.kind === "profile") {
    return [data.profile.name, data.profile.intention, data.profile.city].filter(Boolean).join(" · ");
  }
  if (section.kind === "skills") return `${data.skills.length} 项`;
  if (section.kind === "works") return `${data.works.length} 段`;
  if (section.kind === "edus") return `${data.edus.length} 段`;
  if (section.kind === "projects") return `${data.projects.length} 段`;
  if (section.kind === "orgs") return `${data.orgs?.length ?? 0} 段`;
  if (section.kind === "research") return `${data.research?.length ?? 0} 段`;
  if (section.kind === "portfolio") return `${data.portfolio?.length ?? 0} 段`;
  if (section.kind === "summary") return "个人总结";
  return "";
}

function sectionBody(
  section: ResumeSection,
  data: ResumeData,
  onChange: Props["onChange"],
  itemUi: ItemUi,
) {
  if (section.kind === "profile") return <ProfileModule data={data} onChange={onChange} />;
  if (section.kind === "skills") return <SkillModule data={data} onChange={onChange} />;
  if (section.kind === "works") return <WorkModule data={data} onChange={onChange} {...itemUi} />;
  if (section.kind === "edus") return <EduModule data={data} onChange={onChange} {...itemUi} />;
  if (section.kind === "projects") return <ProjectModule data={data} onChange={onChange} {...itemUi} />;
  if (section.kind === "orgs") return <OrgModule data={data} onChange={onChange} {...itemUi} />;
  if (section.kind === "research") return <ResearchModule data={data} onChange={onChange} {...itemUi} />;
  if (section.kind === "portfolio") return <PortfolioModule data={data} onChange={onChange} {...itemUi} />;
  return (
    <div className="px-4 pb-4">
      <RichText value={section.html || ""} fieldPath={`sections.${section.id}.html`} onChange={(html) => onChange((prev) => ({
        ...prev,
        sections: sectionsOf(prev).map((s) => (s.id === section.id ? { ...s, html } : s)),
      }))} />
    </div>
  );
}

function ProfileModule({ data, onChange }: { data: ResumeData; onChange: Props["onChange"] }) {
  const p = data.profile;
  const setP = (patch: Partial<typeof p>) =>
    onChange((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  const statusOptions = STATUS_OPTIONS.includes(p.status) || !p.status ? STATUS_OPTIONS : [p.status, ...STATUS_OPTIONS];

  return (
    <div className="px-4 pb-4">
      <div className={grid2Class}>
        <Field label="姓名">
          <TextInput value={p.name} onChange={(name) => setP({ name })} fieldPath="profile.name" />
        </Field>
        <Field label="添加头像">
          <FileInput
            accept="image/*"
            onChange={(file) => {
              const reader = new FileReader();
              reader.onload = () => setP({ avatar: String(reader.result) });
              reader.readAsDataURL(file);
            }}
          />
        </Field>
        <Field label="电话">
          <TextInput value={p.phone} onChange={(phone) => setP({ phone })} fieldPath="profile.phone" />
        </Field>
        <Field label="邮箱">
          <TextInput value={p.email} onChange={(email) => setP({ email })} fieldPath="profile.email" />
        </Field>
        <Field label="现居城市">
          <TextInput value={p.city} onChange={(city) => setP({ city })} placeholder="如：杭州" fieldPath="profile.city" />
        </Field>
      </div>
      <h3 className="mt-4 mb-2 text-xs font-bold">求职意向</h3>
      <div className={grid2Class}>
        <Field label="状态">
          <Select value={p.status} onChange={(status) => setP({ status })} fieldPath="profile.status">
            <option value="">请选择</option>
            {statusOptions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="意向城市">
          <TextInput value={p.targetCity} onChange={(targetCity) => setP({ targetCity })} fieldPath="profile.targetCity" />
        </Field>
        <Field label="期望职位">
          <TextInput value={p.intention} onChange={(intention) => setP({ intention })} fieldPath="profile.intention" />
        </Field>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr_auto_1fr] items-center gap-2">
        <span className="label-text text-xs">期望薪资</span>
        <Select value={p.salaryMin} onChange={(salaryMin) => setP({ salaryMin })} fieldPath="profile.salaryMin">
          <option value="">最低薪资</option>
          {SALARY.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <span>-</span>
        <Select value={p.salaryMax} onChange={(salaryMax) => setP({ salaryMax })} fieldPath="profile.salaryMax">
          <option value="">最高薪资</option>
          {SALARY.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </div>
      <SocialChipGroup
        values={p.social}
        onAdd={(key) => setP({ social: { ...p.social, [key]: p.social[key] ?? emptySocialEntry() } })}
        onChange={(key, patch) => {
          const prev = p.social[key] ?? emptySocialEntry();
          setP({ social: { ...p.social, [key]: { ...prev, ...patch } } });
        }}
        onRemove={(key) => {
          const next = { ...p.social };
          delete next[key];
          setP({ social: next });
        }}
      />
      <ChipGroup
        title="其他信息"
        fields={EXTRA_FIELDS}
        values={p.extra}
        onAdd={(key) => setP({ extra: { ...p.extra, [key]: p.extra[key] ?? "" } })}
        onChange={(key, v) => setP({ extra: { ...p.extra, [key]: v } })}
        onRemove={(key) => {
          const next = { ...p.extra };
          delete next[key];
          setP({ extra: next });
        }}
      />
    </div>
  );
}

function SocialChipGroup({
  values,
  onAdd,
  onChange,
  onRemove,
}: {
  values: Partial<Record<SocialKey, SocialEntry>>;
  onAdd: (key: SocialKey) => void;
  onChange: (key: SocialKey, patch: Partial<SocialEntry>) => void;
  onRemove: (key: SocialKey) => void;
}) {
  return (
    <div>
      <div className="mt-4 mb-2 text-xs font-bold">社交信息</div>
      <div className="flex flex-wrap gap-2">
        {SOCIAL_FIELDS.map((f) =>
          f.key in values ? (
            <div key={f.key} className="flex w-full items-end gap-1">
              <Field label={f.label} className="min-w-0 flex-1">
                <TextInput
                  value={values[f.key]?.text || ""}
                  onChange={(text) => onChange(f.key, { text })}
                  placeholder={f.textPlaceholder}
                  fieldPath={`profile.social.${f.key}.text`}
                />
              </Field>
              {f.linkable ? (
                <Field label="链接" className="min-w-0 flex-1">
                  <TextInput
                    value={values[f.key]?.url || ""}
                    onChange={(url) => onChange(f.key, { url })}
                    placeholder={f.urlPlaceholder}
                    fieldPath={`profile.social.${f.key}.url`}
                  />
                </Field>
              ) : null}
              <IconButton label="移除" icon="x" onClick={() => onRemove(f.key)} />
            </div>
          ) : (
            <button key={f.key} type="button" className="btn btn-dash btn-sm" onClick={() => onAdd(f.key)}>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                <path fill="currentColor" d="M11 5a1 1 0 112 0v6h6a1 1 0 110 2h-6v6a1 1 0 11-2 0v-6H5a1 1 0 110-2h6V5z" />
              </svg>
              {f.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function ChipGroup<K extends string>({
  title,
  fields,
  values,
  onAdd,
  onChange,
  onRemove,
}: {
  title: string;
  fields: { key: K; label: string }[];
  values: Partial<Record<K, string>>;
  onAdd: (key: K) => void;
  onChange: (key: K, v: string) => void;
  onRemove: (key: K) => void;
}) {
  return (
    <div>
      <div className="mt-4 mb-2 text-xs font-bold">{title}</div>
      <div className="flex flex-wrap gap-2">
        {fields.map((f) =>
          f.key in values ? (
            <div key={f.key} className="flex w-full items-end gap-1">
              <Field label={f.label} className="min-w-0 flex-1">
                <TextInput value={values[f.key] || ""} onChange={(v) => onChange(f.key, v)} fieldPath={`profile.extra.${f.key}`} />
              </Field>
              <IconButton label="移除" icon="x" onClick={() => onRemove(f.key)} />
            </div>
          ) : (
            <button key={f.key} type="button" className="btn btn-dash btn-sm" onClick={() => onAdd(f.key)}>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                <path fill="currentColor" d="M11 5a1 1 0 112 0v6h6a1 1 0 110 2h-6v6a1 1 0 11-2 0v-6H5a1 1 0 110-2h6V5z" />
              </svg>
              {f.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function SkillModule({ data, onChange }: { data: ResumeData; onChange: Props["onChange"] }) {
  const skill = data.skills[0];
  return (
    <div className="px-4 pb-4">
      <RichText
        value={skill?.html || ""}
        fieldPath="skills.0.html"
        onChange={(html) =>
          onChange((prev) => ({
            ...prev,
            skills: prev.skills.length
              ? prev.skills.map((s) => (s.id === skill?.id ? { ...s, html } : s))
              : [{ id: "skill-1", html }],
          }))
        }
      />
    </div>
  );
}

function patchList<T extends { id: string }>(items: T[], id: string, patch: Partial<T>) {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

interface ItemUi {
  closedItems: Record<string, boolean>;
  startItemDrag: (
    e: ReactPointerEvent<HTMLElement>,
    key: ItemKey,
    id: string,
    title: string,
  ) => void;
  draggingId?: string;
}

function WorkModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  return (
    <>
      {data.works.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="works"
          title={item.title || "未填写公司"}
          summary={[item.role, monthRange(item.start, item.end)].filter(Boolean).join(" · ")}
          open={!closedItems[item.id]}
          onDelete={() => onChange((prev) => ({ ...prev, works: prev.works.filter((w) => w.id !== item.id) }))}
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "works", item.id, item.title || "未填写公司")}
        >
          <WorkFields item={item} onChange={onChange} />
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, works: [...prev.works, emptyWork()] }))}>
        添加一段工作经历
      </AddRowButton>
    </>
  );
}

function WorkFields({ item, onChange }: { item: ExperienceItem; onChange: Props["onChange"] }) {
  return (
    <>
      <div className={grid2Class}>
        <Field label="公司名称">
          <TextInput
            value={item.title}
            fieldPath={`works.${item.id}.title`}
            onChange={(title) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { title }) }))}
          />
        </Field>
        <Field label="职位名称">
          <TextInput
            value={item.role}
            fieldPath={`works.${item.id}.role`}
            onChange={(role) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { role }) }))}
          />
        </Field>
        <Field label="所在部门">
          <TextInput
            value={item.department}
            fieldPath={`works.${item.id}.department`}
            onChange={(department) =>
              onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { department }) }))
            }
            placeholder="选填"
          />
        </Field>
        <Field label="所在城市">
          <TextInput
            value={item.city}
            fieldPath={`works.${item.id}.city`}
            onChange={(city) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { city }) }))}
          />
        </Field>
        <Field label="开始时间">
          <MonthInput
            value={item.start}
            fieldPath={`works.${item.id}.start`}
            onChange={(start) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { start }) }))}
          />
        </Field>
        <Field label="结束时间">
          <MonthInput
            value={item.end}
            fieldPath={`works.${item.id}.end`}
            onChange={(end) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { end }) }))}
          />
        </Field>
      </div>
      <RichText
        value={item.html}
        fieldPath={`works.${item.id}.html`}
        onChange={(html) => onChange((prev) => ({ ...prev, works: patchList(prev.works, item.id, { html }) }))}
      />
    </>
  );
}

function EduModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  return (
    <>
      {data.edus.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="edus"
          title={item.school || "未填写学校"}
          summary={[item.major, item.degree, monthRange(item.start, item.end)].filter(Boolean).join(" · ")}
          open={!closedItems[item.id]}
          onDelete={() => onChange((prev) => ({ ...prev, edus: prev.edus.filter((w) => w.id !== item.id) }))}
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "edus", item.id, item.school || "未填写学校")}
        >
          <EduFields item={item} onChange={onChange} />
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, edus: [...prev.edus, emptyEdu()] }))}>
        添加一段教育经历
      </AddRowButton>
    </>
  );
}

function EduFields({ item, onChange }: { item: EducationItem; onChange: Props["onChange"] }) {
  return (
    <>
      <div className={grid2Class}>
        <Field label="学校名称">
          <TextInput
            value={item.school}
            fieldPath={`edus.${item.id}.school`}
            onChange={(school) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { school }) }))}
          />
        </Field>
        <Field label="专业">
          <TextInput
            value={item.major}
            fieldPath={`edus.${item.id}.major`}
            onChange={(major) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { major }) }))}
          />
        </Field>
        <Field label="学历">
          <Select
            value={item.degree}
            fieldPath={`edus.${item.id}.degree`}
            onChange={(degree) =>
              onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { degree }) }))
            }
          >
            {DEGREE_OPTIONS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </Field>
        <Field label="类型">
          <Select
            value={item.studyType}
            fieldPath={`edus.${item.id}.studyType`}
            onChange={(studyType) =>
              onChange((prev) => ({
                ...prev,
                edus: patchList(prev.edus, item.id, { studyType }),
              }))
            }
          >
            {STUDY_TYPE_OPTIONS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </Field>
        <Field label="学院">
          <TextInput
            value={item.college}
            fieldPath={`edus.${item.id}.college`}
            onChange={(college) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { college }) }))}
          />
        </Field>
        <Field label="所在城市">
          <TextInput
            value={item.city}
            fieldPath={`edus.${item.id}.city`}
            onChange={(city) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { city }) }))}
          />
        </Field>
        <Field label="开始时间">
          <MonthInput
            value={item.start}
            fieldPath={`edus.${item.id}.start`}
            onChange={(start) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { start }) }))}
          />
        </Field>
        <Field label="结束时间">
          <MonthInput
            value={item.end}
            fieldPath={`edus.${item.id}.end`}
            onChange={(end) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { end }) }))}
          />
        </Field>
      </div>
      <RichText
        value={item.html}
        fieldPath={`edus.${item.id}.html`}
        onChange={(html) => onChange((prev) => ({ ...prev, edus: patchList(prev.edus, item.id, { html }) }))}
      />
    </>
  );
}

function ProjectModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  return (
    <>
      {data.projects.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="projects"
          title={item.title || "未填写项目"}
          summary={[item.role, monthRange(item.start, item.end)].filter(Boolean).join(" · ")}
          open={!closedItems[item.id]}
          onDelete={() =>
            onChange((prev) => ({ ...prev, projects: prev.projects.filter((w) => w.id !== item.id) }))
          }
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "projects", item.id, item.title || "未填写项目")}
        >
          <ProjectFields item={item} onChange={onChange} />
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, projects: [...prev.projects, emptyProject()] }))}>
        添加一段项目经历
      </AddRowButton>
    </>
  );
}

function ProjectFields({ item, onChange }: { item: ExperienceItem; onChange: Props["onChange"] }) {
  return (
    <>
      <div className={grid2Class}>
        <Field label="经历名称" className="col-span-2">
          <TextInput
            value={item.title}
            fieldPath={`projects.${item.id}.title`}
            onChange={(title) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { title }) }))
            }
          />
        </Field>
        <Field label="你的角色">
          <TextInput
            value={item.role}
            fieldPath={`projects.${item.id}.role`}
            onChange={(role) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { role }) }))
            }
          />
        </Field>
        <Field label="所在部门">
          <TextInput
            value={item.department}
            fieldPath={`projects.${item.id}.department`}
            onChange={(department) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { department }) }))
            }
            placeholder="选填"
          />
        </Field>
        <Field label="所在城市">
          <TextInput
            value={item.city}
            fieldPath={`projects.${item.id}.city`}
            onChange={(city) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { city }) }))
            }
          />
        </Field>
        <Field label="开始时间">
          <MonthInput
            value={item.start}
            fieldPath={`projects.${item.id}.start`}
            onChange={(start) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { start }) }))
            }
          />
        </Field>
        <Field label="结束时间">
          <MonthInput
            value={item.end}
            fieldPath={`projects.${item.id}.end`}
            onChange={(end) =>
              onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { end }) }))
            }
          />
        </Field>
      </div>
      <RichText
        value={item.html}
        fieldPath={`projects.${item.id}.html`}
        onChange={(html) => onChange((prev) => ({ ...prev, projects: patchList(prev.projects, item.id, { html }) }))}
      />
    </>
  );
}

function OrgModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  const items = data.orgs ?? [];
  return (
    <>
      {items.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="orgs"
          title={item.title || "未填写组织"}
          summary={[item.role, monthRange(item.start, item.end)].filter(Boolean).join(" · ")}
          open={!closedItems[item.id]}
          onDelete={() => onChange((prev) => ({ ...prev, orgs: (prev.orgs ?? []).filter((w) => w.id !== item.id) }))}
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "orgs", item.id, item.title || "未填写组织")}
        >
          <NamedExpFields
            item={item}
            collection="orgs"
            nameLabel="组织/活动名称"
            onPatch={(patch) => onChange((prev) => ({ ...prev, orgs: patchList(prev.orgs ?? [], item.id, patch) }))}
          />
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, orgs: [...(prev.orgs ?? []), emptyWork()] }))}>
        添加一段社团和组织经历
      </AddRowButton>
    </>
  );
}

function ResearchModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  const items = data.research ?? [];
  return (
    <>
      {items.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="research"
          title={item.title || "未填写经历"}
          summary={[item.role, monthRange(item.start, item.end)].filter(Boolean).join(" · ")}
          open={!closedItems[item.id]}
          onDelete={() =>
            onChange((prev) => ({ ...prev, research: (prev.research ?? []).filter((w) => w.id !== item.id) }))
          }
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "research", item.id, item.title || "未填写经历")}
        >
          <NamedExpFields
            item={item}
            collection="research"
            nameLabel="经历名称"
            onPatch={(patch) =>
              onChange((prev) => ({ ...prev, research: patchList(prev.research ?? [], item.id, patch) }))
            }
          />
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, research: [...(prev.research ?? []), emptyWork()] }))}>
        添加一段研究经历
      </AddRowButton>
    </>
  );
}

function NamedExpFields({
  item,
  collection,
  nameLabel,
  onPatch,
}: {
  item: ExperienceItem;
  collection: "orgs" | "research";
  nameLabel: string;
  onPatch: (patch: Partial<ExperienceItem>) => void;
}) {
  const path = (field: string) => `${collection}.${item.id}.${field}`;
  return (
    <>
      <div className={grid2Class}>
        <Field label={nameLabel} className="col-span-2">
          <TextInput value={item.title} fieldPath={path("title")} onChange={(title) => onPatch({ title })} />
        </Field>
        <Field label="你的角色">
          <TextInput value={item.role} fieldPath={path("role")} onChange={(role) => onPatch({ role })} />
        </Field>
        <Field label="所在部门">
          <TextInput value={item.department} fieldPath={path("department")} onChange={(department) => onPatch({ department })} placeholder="选填" />
        </Field>
        <Field label="所在城市">
          <TextInput value={item.city} fieldPath={path("city")} onChange={(city) => onPatch({ city })} />
        </Field>
        <Field label="开始时间">
          <MonthInput value={item.start} fieldPath={path("start")} onChange={(start) => onPatch({ start })} />
        </Field>
        <Field label="结束时间">
          <MonthInput value={item.end} fieldPath={path("end")} onChange={(end) => onPatch({ end })} />
        </Field>
      </div>
      <RichText value={item.html} fieldPath={path("html")} onChange={(html) => onPatch({ html })} />
    </>
  );
}

function PortfolioModule({ data, onChange, closedItems, startItemDrag, draggingId }: { data: ResumeData; onChange: Props["onChange"] } & ItemUi) {
  const items = data.portfolio ?? [];
  return (
    <>
      {items.map((item) => (
        <ItemShell
          key={item.id}
          id={item.id}
          group="portfolio"
          title={item.title || "未填写作品"}
          summary={item.url}
          open={!closedItems[item.id]}
          onDelete={() =>
            onChange((prev) => ({ ...prev, portfolio: (prev.portfolio ?? []).filter((w) => w.id !== item.id) }))
          }
          dragging={draggingId === item.id}
          onSortPointerDown={(e) => startItemDrag(e, "portfolio", item.id, item.title || "未填写作品")}
        >
          <div className={grid2Class}>
            <Field label="作品名称" className="col-span-2">
              <TextInput
                value={item.title}
                fieldPath={`portfolio.${item.id}.title`}
                onChange={(title) =>
                  onChange((prev) => ({ ...prev, portfolio: patchList(prev.portfolio ?? [], item.id, { title }) }))
                }
              />
            </Field>
            <Field label="作品链接" className="col-span-2">
              <TextInput
                value={item.url}
                fieldPath={`portfolio.${item.id}.url`}
                onChange={(url) =>
                  onChange((prev) => ({ ...prev, portfolio: patchList(prev.portfolio ?? [], item.id, { url }) }))
                }
                placeholder="请粘贴作品链接"
              />
            </Field>
          </div>
        </ItemShell>
      ))}
      <AddRowButton onClick={() => onChange((prev) => ({ ...prev, portfolio: [...(prev.portfolio ?? []), emptyPortfolio()] }))}>
        添加一段作品集
      </AddRowButton>
    </>
  );
}
