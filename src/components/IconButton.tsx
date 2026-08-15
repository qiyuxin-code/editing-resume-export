export function IconButton({
  label,
  onClick,
  icon,
}: {
  label: string;
  onClick: () => void;
  icon?: "trash" | "x" | "edit" | "plus" | "settings";
}) {
  const kind = icon ?? "trash";
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="btn btn-ghost btn-square btn-sm shrink-0"
      onClick={onClick}
    >
      {kind === "settings" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M11.2 2a1 1 0 00-.9.7l-.2 1.6a7 7 0 00-1.7.7l-1.4-.8a1 1 0 00-1.2.2L4.4 5.8a1 1 0 00-.2 1.2l.8 1.4a7 7 0 00-.7 1.7l-1.6.2A1 1 0 002 11.2v1.6a1 1 0 00.7.9l1.6.2c.1.6.4 1.2.7 1.7l-.8 1.4a1 1 0 00.2 1.2l1.4 1.4a1 1 0 001.2.2l1.4-.8c.5.3 1.1.6 1.7.7l.2 1.6a1 1 0 00.9.7h1.6a1 1 0 00.9-.7l.2-1.6a7 7 0 001.7-.7l1.4.8a1 1 0 001.2-.2l1.4-1.4a1 1 0 00.2-1.2l-.8-1.4c.3-.5.6-1.1.7-1.7l1.6-.2a1 1 0 00.7-.9v-1.6a1 1 0 00-.7-.9l-1.6-.2a7 7 0 00-.7-1.7l.8-1.4a1 1 0 00-.2-1.2L18.2 4.4a1 1 0 00-1.2-.2l-1.4.8a7 7 0 00-1.7-.7l-.2-1.6A1 1 0 0012.8 2h-1.6zM12 9a3 3 0 100 6 3 3 0 000-6z"
          />
        </svg>
      ) : kind === "x" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="currentColor"
            d="M6.2 5.2a1 1 0 011.4 0L12 9.6l4.4-4.4a1 1 0 111.4 1.4L13.4 11l4.4 4.4a1 1 0 01-1.4 1.4L12 12.4l-4.4 4.4a1 1 0 01-1.4-1.4L10.6 11 6.2 6.6a1 1 0 010-1.4z"
          />
        </svg>
      ) : kind === "edit" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="currentColor"
            d="M4 17.3V20h2.7l8-8-2.7-2.7-8 8zM18.4 8.3a.7.7 0 000-1l-1.7-1.7a.7.7 0 00-1 0l-1.3 1.3 2.7 2.7 1.3-1.3z"
          />
        </svg>
      ) : kind === "plus" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path fill="currentColor" d="M11 5a1 1 0 112 0v6h6a1 1 0 110 2h-6v6a1 1 0 11-2 0v-6H5a1 1 0 110-2h6V5z" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="currentColor"
            d="M9 3h6a1 1 0 011 1v1h4a1 1 0 110 2h-1v12a3 3 0 01-3 3H8a3 3 0 01-3-3V7H4a1 1 0 110-2h4V4a1 1 0 011-1zm1 3h4V5h-4v1zM7 7v12a1 1 0 001 1h8a1 1 0 001-1V7H7zm3 3a1 1 0 012 0v7a1 1 0 11-2 0v-7zm4 0a1 1 0 012 0v7a1 1 0 11-2 0v-7z"
          />
        </svg>
      )}
    </button>
  );
}
