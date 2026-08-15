import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { addBtnClass, fileInputClass, inputClass, selectClass } from "../ui";

export function Field({
  label,
  children,
  className = "",
}: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label ? <span className="label-text text-xs">{label}</span> : null}
      {children}
    </div>
  );
}

/** 打开后点页面任意处（或 Escape）收起。点面板内部不关。 */
export function Popover({
  open,
  onOpenChange,
  trigger,
  children,
  className = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (ref.current?.contains(e.target as Node)) return;
      onOpenChange(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={ref} className={`dropdown ${open ? "dropdown-open" : ""} ${className}`}>
      {trigger}
      {open ? children : null}
    </div>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  fieldPath,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** AI 右键定位用:形如 "profile.name" / "works.<id>.title" */
  fieldPath?: string;
}) {
  return (
    <input
      className={inputClass}
      value={value}
      placeholder={placeholder || "请输入"}
      data-field-path={fieldPath}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function MonthInput({
  value,
  onChange,
  placeholder,
  fieldPath,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  fieldPath?: string;
}) {
  return (
    <input
      className={inputClass}
      type="month"
      value={value}
      placeholder={placeholder}
      data-field-path={fieldPath}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function optionMeta(node: ReactNode): { value: string; label: string } | null {
  if (!isValidElement<{ value?: string; children?: ReactNode }>(node) || node.type !== "option") return null;
  const label = String(node.props.children ?? "");
  return { value: node.props.value != null ? String(node.props.value) : label, label };
}

export function Select({
  value,
  onChange,
  children,
  fieldPath,
}: {
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  fieldPath?: string;
}) {
  const [open, setOpen] = useState(false);
  const options = Children.toArray(children).flatMap((child) => {
    const meta = optionMeta(child);
    return meta ? [meta] : [];
  });
  const current = options.find((o) => o.value === value);
  const shown = current?.label || current?.value || "请选择";

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      className="w-full"
      trigger={
        <button type="button" className={`${selectClass} justify-between font-normal`} data-field-path={fieldPath} onClick={() => setOpen((v) => !v)}>
          <span className={`truncate ${value ? "" : "opacity-50"}`}>{shown}</span>
        </button>
      }
    >
      <ul className="dropdown-content menu bg-base-100 rounded-box z-30 w-full p-1 shadow max-h-60 overflow-auto">
        {options.map((o) => (
          <li key={o.value || "__empty"}>
            <button
              type="button"
              className={o.value === value ? "menu-active" : ""}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label || "请选择"}
            </button>
          </li>
        ))}
      </ul>
    </Popover>
  );
}

export function FileInput({
  accept,
  onChange,
}: {
  accept?: string;
  onChange: (file: File) => void;
}) {
  return (
    <input
      className={fileInputClass}
      type="file"
      accept={accept}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) onChange(file);
      }}
    />
  );
}

export function AddRowButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className={addBtnClass} type="button" onClick={onClick}>
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path fill="currentColor" d="M11 5a1 1 0 112 0v6h6a1 1 0 110 2h-6v6a1 1 0 11-2 0v-6H5a1 1 0 110-2h6V5z" />
      </svg>
      {children}
    </button>
  );
}
