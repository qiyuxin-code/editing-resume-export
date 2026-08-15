import { useEffect, useRef } from "react";

interface Props {
  value: string;
  onChange: (html: string) => void;
  /** AI 右键定位用:形如 "works.<id>.html" / "skills.0.html" */
  fieldPath?: string;
}

const toolBtn = "btn btn-ghost btn-square btn-xs";

function Icon({ d, evenodd }: { d: string; evenodd?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" focusable="false" aria-hidden>
      <path d={d} fill="currentColor" fillRule={evenodd ? "evenodd" : "nonzero"} />
    </svg>
  );
}

const ICONS = {
  undo: "M6.4 8H12c3.7 0 6.2 2 6.8 5.1.6 2.7-.4 5.6-2.3 6.8a1 1 0 01-1-1.8c1.1-.6 1.8-2.7 1.4-4.6-.5-2.1-2.1-3.5-4.9-3.5H6.4l3.3 3.3a1 1 0 11-1.4 1.4l-5-5a1 1 0 010-1.4l5-5a1 1 0 011.4 1.4L6.4 8z",
  redo: "M17.6 10H12c-2.8 0-4.4 1.4-4.9 3.5-.4 2 .3 4 1.4 4.6a1 1 0 11-1 1.8c-2-1.2-2.9-4.1-2.3-6.8.6-3 3-5.1 6.8-5.1h5.6l-3.3-3.3a1 1 0 111.4-1.4l5 5a1 1 0 010 1.4l-5 5a1 1 0 01-1.4-1.4l3.3-3.3z",
  bold: "M7.8 19c-.3 0-.5 0-.6-.2l-.2-.5V5.7c0-.2 0-.4.2-.5l.6-.2h5c1.5 0 2.7.3 3.5 1 .7.6 1.1 1.4 1.1 2.5a3 3 0 01-.6 1.9c-.4.6-1 1-1.6 1.2.4.1.9.3 1.3.6s.8.7 1 1.2c.4.4.5 1 .5 1.6 0 1.3-.4 2.3-1.3 3-.8.7-2.1 1-3.8 1H7.8zm5-8.3c.6 0 1.2-.1 1.6-.5.4-.3.6-.7.6-1.3 0-1.1-.8-1.7-2.3-1.7H9.3v3.5h3.4zm.5 6c.7 0 1.3-.1 1.7-.4.4-.4.6-.9.6-1.5s-.2-1-.7-1.4c-.4-.3-1-.4-2-.4H9.4v3.8h4z",
  italic:
    "M16.7 4.7l-.1.9h-.3c-.6 0-1 0-1.4.3-.3.3-.4.6-.5 1.1l-2.1 9.8v.6c0 .5.4.8 1.4.8h.2l-.2.8H8l.2-.8h.2c1.1 0 1.8-.5 2-1.5l2-9.8.1-.5c0-.6-.4-.8-1.4-.8h-.3l.2-.9h5.8z",
  alignLeft:
    "M5 5h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 110-2zm0 4h8c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 110-2zm0 8h8c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 010-2zm0-4h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 010-2z",
  alignRight:
    "M5 5h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 110-2zm6 4h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm0 8h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm-6-4h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 010-2z",
  justify:
    "M5 5h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 110-2zm0 4h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 110-2zm0 4h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 010-2zm0 4h14c.6 0 1 .4 1 1s-.4 1-1 1H5a1 1 0 010-2z",
  ul: "M11 5h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm0 6h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm0 6h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zM4.5 6c0-.4.1-.8.4-1 .3-.4.7-.5 1.1-.5.4 0 .8.1 1 .4.4.3.5.7.5 1.1 0 .4-.1.8-.4 1-.3.4-.7.5-1.1.5-.4 0-.8-.1-1-.4-.4-.3-.5-.7-.5-1.1zm0 6c0-.4.1-.8.4-1 .3-.4.7-.5 1.1-.5.4 0 .8.1 1 .4.4.3.5.7.5 1.1 0 .4-.1.8-.4 1-.3.4-.7.5-1.1.5-.4 0-.8-.1-1-.4-.4-.3-.5-.7-.5-1.1zm0 6c0-.4.1-.8.4-1 .3-.4.7-.5 1.1-.5.4 0 .8.1 1 .4.4.3.5.7.5 1.1 0 .4-.1.8-.4 1-.3.4-.7.5-1.1.5-.4 0-.8-.1-1-.4-.4-.3-.5-.7-.5-1.1z",
  ol: "M10 17h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm0-6h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 010-2zm0-6h8c.6 0 1 .4 1 1s-.4 1-1 1h-8a1 1 0 110-2zM6 4v3.5c0 .3-.2.5-.5.5a.5.5 0 01-.5-.5V5h-.5a.5.5 0 010-1H6zm-1 8.8l.2.2h1.3c.3 0 .5.2.5.5s-.2.5-.5.5H4.9a1 1 0 01-.9-1V13c0-.4.3-.8.6-1l1.2-.4.2-.3a.2.2 0 00-.2-.2H4.5a.5.5 0 01-.5-.5c0-.3.2-.5.5-.5h1.6c.5 0 .9.4.9 1v.1c0 .4-.3.8-.6 1l-1.2.4-.2.3zM7 17v2c0 .6-.4 1-1 1H4.5a.5.5 0 010-1h1.2c.2 0 .3-.1.3-.3 0-.2-.1-.3-.3-.3H4.4a.4.4 0 110-.8h1.3c.2 0 .3-.1.3-.3 0-.2-.1-.3-.3-.3H4.5a.5.5 0 110-1H6c.6 0 1 .4 1 1z",
  outdent:
    "M7 5h12c.6 0 1 .4 1 1s-.4 1-1 1H7a1 1 0 110-2zm5 4h7c.6 0 1 .4 1 1s-.4 1-1 1h-7a1 1 0 010-2zm0 4h7c.6 0 1 .4 1 1s-.4 1-1 1h-7a1 1 0 010-2zm-5 4h12a1 1 0 010 2H7a1 1 0 010-2zm1.6-3.8a1 1 0 01-1.2 1.6l-3-2a1 1 0 010-1.6l3-2a1 1 0 011.2 1.6L6.8 12l1.8 1.2z",
  indent:
    "M7 5h12c.6 0 1 .4 1 1s-.4 1-1 1H7a1 1 0 110-2zm5 4h7c.6 0 1 .4 1 1s-.4 1-1 1h-7a1 1 0 010-2zm0 4h7c.6 0 1 .4 1 1s-.4 1-1 1h-7a1 1 0 010-2zm-5 4h12a1 1 0 010 2H7a1 1 0 010-2zm-2.6-3.8L6.2 12l-1.8-1.2a1 1 0 011.2-1.6l3 2a1 1 0 010 1.6l-3 2a1 1 0 11-1.2-1.6z",
  link: "M6.2 12.3a1 1 0 011.4 1.4l-2.1 2a2 2 0 102.7 2.8l4.8-4.8a1 1 0 000-1.4 1 1 0 111.4-1.3 2.9 2.9 0 010 4L9.6 20a3.9 3.9 0 01-5.5-5.5l2-2zm11.6-.6a1 1 0 01-1.4-1.4l2-2a2 2 0 10-2.6-2.8L11 10.3a1 1 0 000 1.4A1 1 0 119.6 13a2.9 2.9 0 010-4L14.4 4a3.9 3.9 0 015.5 5.5l-2 2z",
  clear:
    "M13.2 6a1 1 0 010 .2l-2.6 10a1 1 0 01-1 .8h-.2a.8.8 0 01-.8-1l2.6-10H8a1 1 0 110-2h9a1 1 0 010 2h-3.8zM5 18h7a1 1 0 010 2H5a1 1 0 010-2zm13 1.5L16.5 18 15 19.5a.7.7 0 01-1-1l1.5-1.5-1.5-1.5a.7.7 0 011-1l1.5 1.5 1.5-1.5a.7.7 0 011 1L17.5 17l1.5 1.5a.7.7 0 01-1 1z",
};

function Tool({
  label,
  icon,
  evenodd,
  onClick,
}: {
  label: string;
  icon: string;
  evenodd?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={toolBtn}
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon d={icon} evenodd={evenodd} />
    </button>
  );
}

export function RichText({ value, onChange, fieldPath }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    if (focused.current) return;
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || "";
    }
  }, [value]);

  function run(command: string, commandValue?: string) {
    ref.current?.focus();
    dirty.current = true;
    document.execCommand(command, false, commandValue);
    onChange(ref.current?.innerHTML || "");
  }

  function insertLink() {
    const url = window.prompt("链接地址");
    if (url === null) return;
    if (!url.trim()) {
      run("unlink");
      return;
    }
    run("createLink", url.trim());
  }

  return (
    <div className="card card-border bg-base-100 mt-3 overflow-hidden">
      <div role="toolbar" className="flex flex-wrap gap-0.5 bg-base-200 px-1 py-1">
        <Tool label="撤销" icon={ICONS.undo} onClick={() => run("undo")} />
        <Tool label="重做" icon={ICONS.redo} onClick={() => run("redo")} />
        <Tool label="粗体" icon={ICONS.bold} evenodd onClick={() => run("bold")} />
        <Tool label="斜体" icon={ICONS.italic} evenodd onClick={() => run("italic")} />
        <Tool label="左边对齐" icon={ICONS.alignLeft} evenodd onClick={() => run("justifyLeft")} />
        <Tool label="右边对齐" icon={ICONS.alignRight} evenodd onClick={() => run("justifyRight")} />
        <Tool label="两端对齐" icon={ICONS.justify} evenodd onClick={() => run("justifyFull")} />
        <Tool label="项目符号" icon={ICONS.ul} evenodd onClick={() => run("insertUnorderedList")} />
        <Tool label="编号列表" icon={ICONS.ol} evenodd onClick={() => run("insertOrderedList")} />
        <Tool label="减少缩进" icon={ICONS.outdent} evenodd onClick={() => run("outdent")} />
        <Tool label="增加缩进" icon={ICONS.indent} evenodd onClick={() => run("indent")} />
        <Tool label="插入/编辑链接" icon={ICONS.link} onClick={insertLink} />
        <Tool label="清除格式" icon={ICONS.clear} evenodd onClick={() => run("removeFormat")} />
      </div>
      <div
        ref={ref}
        className="rich-area min-h-40 bg-base-100 px-3 py-2.5 text-[13px] leading-relaxed outline-none"
        contentEditable
        suppressContentEditableWarning
        data-field-path={fieldPath}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
          if (dirty.current) {
            // 用户真的编辑过:写回 DOM 内容
            dirty.current = false;
            onChange(ref.current?.innerHTML || "");
          } else if (ref.current && ref.current.innerHTML !== value) {
            // 外部更新了 value 但 DOM 未同步(focused 保护期间):同步 DOM,不写回
            ref.current.innerHTML = value || "";
          }
        }}
        onInput={() => {
          dirty.current = true;
          onChange(ref.current?.innerHTML || "");
        }}
      />
    </div>
  );
}
