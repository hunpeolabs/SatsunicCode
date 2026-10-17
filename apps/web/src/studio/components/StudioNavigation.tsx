import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Brand from "../../components/Brand";
import { useWords } from "../ui";

export interface StudioDestination {
  id: string;
  label: string;
  group: "home" | "content" | "people" | "manage";
}
const shapes: Record<string, string> = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  content: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5",
  projects: "M3 6V4h6l3 3h9v13H3z",
  catalog: "M3 4h6l3 2 3-2h6v16h-6l-3 2-3-2H3zM12 6v16",
  review: "m4 12 5 5L20 5",
  "dsa-publishing": "m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18",
  interviews: "M3 4h18v13H9l-6 4zM7 8h10M7 12h6",
  community: "M4 21V7h7v14m0-18h9v18M2 21h20M7 10v1m8-4h1m-1 4h1",
  salary: "M3 5h18v14H3zM8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0",
  support: "M4 14v-3a8 8 0 0 1 16 0v3M4 12H2v7h4v-7zm16 0h2v7h-4v-7z",
  site: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18",
  assets: "M3 3h18v18H3zM3 17l6-6 4 4 3-5 5 7",
  access:
    "M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m12 10v-2a4 4 0 0 0-3-4",
  audit: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v6l4 2",
  search: "m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  menu: "M4 6h16M4 12h16M4 18h16",
};
export function StudioIcon({ name }: { name: string }) {
  return (
    <svg className="studio-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={shapes[name] ?? shapes.content} />
    </svg>
  );
}
export function StudioNavigation({
  items,
  view,
  onNavigate,
}: {
  items: StudioDestination[];
  view: string;
  onNavigate: (id: string) => void;
}) {
  const { w } = useWords();
  return (
    <nav aria-label={w("Quản lý nội dung", "Content management")}>
      {(["home", "content", "people", "manage"] as const).map((group) => {
        const children = items.filter((item) => item.group === group);
        if (!children.length) return null;
        return (
          <div className="studio-nav-group" key={group}>
            {group !== "home" && (
              <p className="studio-nav-label">
                {group === "content"
                  ? w("Nội dung & học tập", "Content & learning")
                  : group === "people"
                    ? w("Cộng đồng & học viên", "Community & learners")
                    : w("Quản trị", "Administration")}
              </p>
            )}
            {children.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-current={view === item.id ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <StudioIcon name={item.id} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        );
      })}
    </nav>
  );
}
export function StudioSidebar(props: Parameters<typeof StudioNavigation>[0]) {
  const { w } = useWords();
  return (
    <aside className="studio-sidebar">
      <Link className="studio-brand" to="/">
        <Brand />
      </Link>
      <div className="studio-workspace-name">
        <span>F</span>
        <div>
          <strong>Feedcode Studio</strong>
          <small>{w("Không gian biên tập", "Editorial workspace")}</small>
        </div>
      </div>
      <StudioNavigation {...props} />
      <div className="studio-sidebar-note">
        {w(
          "Nội dung và thao tác theo quyền được cấp.",
          "Content and actions within your granted scope.",
        )}
      </div>
      <Link to="/">{w("Xem Feedcode", "View Feedcode")} ↗</Link>
    </aside>
  );
}
export function StudioNavigationTools(
  props: Parameters<typeof StudioNavigation>[0],
) {
  const { w } = useWords();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"menu" | "search">("search");
  const [query, setQuery] = useState("");
  function open(next: "menu" | "search") {
    if (dialog.current?.open) {
      searchInput.current?.focus();
      return;
    }
    trigger.current = document.activeElement as HTMLElement;
    setMode(next);
    setQuery("");
    dialog.current?.showModal();
    searchInput.current?.focus();
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const filtered = props.items.filter((item) =>
    item.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  function navigate(id: string) {
    dialog.current?.close();
    props.onNavigate(id);
  }
  return (
    <>
      <button
        type="button"
        className="studio-mobile-menu"
        aria-label={w("Mở menu Studio", "Open Studio menu")}
        onClick={() => open("menu")}
      >
        <StudioIcon name="menu" />
      </button>
      <button
        type="button"
        className="studio-search-trigger"
        aria-label={w("Đi đến một mục", "Go to a section")}
        onClick={() => open("search")}
      >
        <StudioIcon name="search" />
        <span>{w("Đi đến…", "Go to…")}</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="studio-navigation-dialog"
        aria-labelledby="studio-navigation-title"
        onClose={(event) => {
          const closedDialog = event.currentTarget;
          if (closedDialog.open) return;
          const ownerDocument = closedDialog.ownerDocument;
          const active = ownerDocument.activeElement;
          if (
            active &&
            active !== ownerDocument.body &&
            active !== ownerDocument.documentElement &&
            !closedDialog.contains(active)
          )
            return;
          if (trigger.current?.isConnected) trigger.current.focus();
        }}
      >
        <div className="studio-section-head">
          <h2 id="studio-navigation-title">
            {mode === "menu"
              ? w("Menu Studio", "Studio menu")
              : w("Đi đến một mục", "Go to a section")}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={w("Đóng menu", "Close menu")}
          >
            ×
          </button>
        </div>
        <label className="studio-field">
          <span>{w("Tìm mục quản lý", "Find a section")}</span>
          <input
            ref={searchInput}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <StudioNavigation {...props} items={filtered} onNavigate={navigate} />
        {!filtered.length && (
          <p role="status">
            {w(
              "Không có mục phù hợp. Thử từ khóa khác.",
              "No matching section. Try another search.",
            )}
          </p>
        )}
      </dialog>
    </>
  );
}
