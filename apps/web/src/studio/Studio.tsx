import { LoadingState } from "../components/LoadingRegion";
import { ScopeLabelsProvider } from "./components/scope-labels";
import Brand from "../components/Brand";
import { brand } from "../brand";
import type { StudioCapabilities } from "../../../../packages/domain/src/studio-management";
import StudioProjects from "./StudioProjects";
import StudioInterviews from "./StudioInterviews";
import StudioCommunity from "./StudioCommunity";
import StudioSupport from "./StudioSupport";
import StudioSite from "./StudioSite";
import StudioAssets from "./StudioAssets";
import StudioAccess from "./StudioAccess";
import StudioOperations from "./StudioOperations";
import { call } from "./api";
import ManagementOverview from "./ManagementOverview";
import { useEffect, useState } from "react";
import { Link, useSearchParams, useBlocker } from "react-router-dom";
import GoogleAction from "../components/GoogleAction";
import { useSession, useAccountControls } from "../session";
import { useLanguage } from "../i18n";
import type { StudioGrant } from "../../../../packages/domain/src/studio";
import { studioError } from "./api";
import { useWords } from "./ui";
import StudioCatalog from "./StudioCatalog";
import StudioLibrary from "./StudioLibrary";
import StudioOverview from "./StudioOverview";
import StudioEditorialEntry from "./StudioEditorialEntry";
import StudioDsaPublishing from "./StudioDsaPublishing";
import "./studio.css";
export default function Studio({
  dark,
  onTheme,
}: {
  dark: boolean;
  onTheme: () => void;
}) {
  const user = useSession(),
    { ready, failed } = useAccountControls(),
    { w, en } = useWords(),
    { toggle } = useLanguage();
  const [capabilities, setCapabilities] = useState<
    StudioCapabilities & {
      organizations?: { id: string; name: string | null }[];
    }
  >();
  const [capabilityUid, setCapabilityUid] = useState<string>();
  const [access, setAccess] = useState<StudioGrant | null>(),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  const [params, setParams] = useSearchParams();
  const [dirty, setDirty] = useState(false);
  const view = params.get("view") ?? "overview",
    id = params.get("id");
  useEffect(() => {
    let alive = true;
    setAccess(undefined);
    setCapabilities(undefined);
    setDirty(false);
    setError("");
    if (!user || user.isAnonymous) return;
    void call<StudioCapabilities>("getStudioCapabilities", {})
      .then((s) => {
        if (alive) {
          setCapabilityUid(user.uid);
          setCapabilities(s);
          setAccess(s.editorial);
        }
      })
      .catch((e) => {
        if (alive) {
          setCapabilityUid(user.uid);
          setAccess(null);
          setError(studioError(e, en));
        }
      });
    return () => {
      alive = false;
    };
  }, [user?.uid, attempt]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 700px)");
    const nav = document.querySelector<HTMLElement>(".studio-sidebar nav");
    const active = nav?.querySelector<HTMLButtonElement>(
      'button[aria-current="page"]',
    );
    let frame = 0;
    const positionActive = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!mobile.matches || !nav || !active) return;
        // Compute against the committed viewport, including WebKit breakpoint/font reflow.
        const outer = nav.getBoundingClientRect(),
          inner = active.getBoundingClientRect();
        if (inner.right > outer.right)
          nav.scrollLeft += inner.right - outer.right;
        else if (inner.left < outer.left)
          nav.scrollLeft -= outer.left - inner.left;
      });
    };
    const observer = new ResizeObserver(positionActive);
    if (nav) observer.observe(nav);
    if (active) observer.observe(active);
    positionActive();
    mobile.addEventListener("change", positionActive);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mobile.removeEventListener("change", positionActive);
    };
  }, [view, capabilities, ready, failed, en]);
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (
      window.confirm(
        w(
          "Phần đang sửa chưa được lưu. Rời trang?",
          "Your edits have not been saved. Leave this page?",
        ),
      )
    ) {
      setDirty(false);
      blocker.proceed();
    } else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    const saved = () => setDirty(false);
    window.addEventListener("studio:saved", saved);
    return () => window.removeEventListener("studio:saved", saved);
  }, []);
  useEffect(() => {
    document.body.dataset.studioDirty = String(dirty);
    return () => {
      delete document.body.dataset.studioDirty;
    };
  }, [dirty]);
  function navigate(next: string, nextId?: string) {
    setParams({ view: next, ...(nextId ? { id: nextId } : {}) });
  }
  if (failed)
    return (
      <section className="narrow studio-gate">
        <h1>{w("Chưa kết nối được tài khoản", "Account connection failed")}</h1>
        <p role="alert">
          {w("Tải lại trang để kết nối lại.", "Reload this page to reconnect.")}
        </p>
        <button onClick={() => window.location.reload()}>
          {w("Tải lại", "Reload")}
        </button>
        <Link to="/">{w("Về trang chủ", "Home")}</Link>
      </section>
    );
  if (
    !ready ||
    (user &&
      !user.isAnonymous &&
      (capabilityUid !== user.uid ||
        (capabilities === undefined && access !== null)))
  )
    return (
      <section className="narrow">
        <LoadingState variant="page" label={w("Đang mở Studio…", "Opening Studio…")} />
      </section>
    );
  if (!user || user.isAnonymous)
    return (
      <section className="narrow studio-gate">
        <p className="eyebrow">{brand.studio}</p>
        <h1>{w("Đăng nhập để mở Studio", "Sign in to open Studio")}</h1>
        <p>
          {w(
            "Studio dành cho người được cấp quyền quản lý nội dung.",
            "Studio is available to authorized content staff.",
          )}
        </p>
        <GoogleAction className="button primary">
          {w("Đăng nhập", "Sign in")}
        </GoogleAction>
      </section>
    );
  if (!capabilities)
    return (
      <section className="narrow studio-gate">
        <h1>{w("Chưa mở được Studio", "Studio is not available")}</h1>
        <p role="alert">{error}</p>
        <button onClick={() => setAttempt((x) => x + 1)}>
          {w("Thử lại", "Retry")}
        </button>
        <Link className="button" to="/">
          {w("Về trang chủ", "Home")}
        </Link>
      </section>
    );
  const management = capabilities.management;
  const has = (...permissions: string[]) =>
    permissions.some((p) => management?.permissions.includes(p as never));
  return (
    <div className="studio-shell">
      <aside className="studio-sidebar">
        <Link className="studio-brand" to="/">
          <Brand />
        </Link>
        <small>STUDIO</small>
        <nav aria-label={w("Quản lý nội dung", "Content management")}>
          {[
            ["overview", w("Tổng quan", "Overview"), true],
            ["content", w("Nội dung", "Content"), !!access],
            ["catalog", w("Thư viện hiện có", "Existing library"), !!access],
            ["review", w("Duyệt & xuất bản", "Review & publish"), !!access],
            ["dsa-publishing", w("Biên tập DSA", "DSA publishing"), !!access],
            [
              "projects",
              w("Dự án & thực hành", "Projects & labs"),
              !!access || has("project-dispatch", "project-review"),
            ],
            [
              "interviews",
              w("Phỏng vấn", "Interviews"),
              has("interview-edit", "interview-review", "interview-release"),
            ],
            [
              "community",
              w("Công ty & đánh giá", "Companies & reviews"),
              has("community"),
            ],
            ["salary", w("Thu nhập", "Compensation"), has("salary")],
            [
              "support",
              w("Hỗ trợ học viên", "Learner support"),
              has("support", "support-dispatch"),
            ],
            [
              "site",
              w("Trang chủ", "Homepage"),
              has("site-edit", "site-review", "site-publish"),
            ],
            [
              "assets",
              w("Tệp & nhập dữ liệu", "Files & imports"),
              has("assets", "import"),
            ],
            ["access", w("Đội ngũ", "Team"), has("access")],
            [
              "audit",
              w("Nhật ký & vận hành", "Activity & operations"),
              !!access || !!capabilities.management,
            ],
          ]
            .filter((row) => row[2])
            .map(([key, label]) => (
              <button
                key={String(key)}
                aria-current={view === key ? "page" : undefined}
                onClick={() => navigate(String(key))}
              >
                {String(label)}
              </button>
            ))}
        </nav>
        <p className="studio-sidebar-note">
          {w(
            "Quản lý bài học, đề lập trình và roadmap.",
            "Manage lessons, coding problems and roadmaps.",
          )}
        </p>
        <Link to="/community/moderation">
          {w("Kiểm duyệt cộng đồng", "Community moderation")} ↗
        </Link>
      </aside>
      <section
        className="studio-workspace"
        key={user.uid}
        onChangeCapture={(e) => {
          if (
            (e.target as HTMLElement).closest(
              "form:not(.studio-toolbar), [data-studio-dirty]",
            )
          )
            setDirty(true);
        }}
      >
        <header className="studio-topbar">
          <span>
            Studio /{" "}
            {id
              ? w("Biên tập", "Editor")
              : ((
                  {
                    overview: w("Tổng quan", "Overview"),
                    content: w("Nội dung", "Content"),
                    projects: w("Dự án & thực hành", "Projects & labs"),
                    interviews: w("Phỏng vấn", "Interviews"),
                    community: w("Công ty & đánh giá", "Companies & reviews"),
                    salary: w("Thu nhập", "Compensation"),
                    support: w("Hỗ trợ học viên", "Learner support"),
                    site: w("Trang chủ", "Homepage"),
                    assets: w("Tệp & nhập dữ liệu", "Files & imports"),
                    access: w("Đội ngũ", "Team"),
                    audit: w("Nhật ký & vận hành", "Activity & operations"),
                    review: w("Duyệt & xuất bản", "Review & publish"),
                    "dsa-publishing": w("Biên tập DSA", "DSA publishing"),
                    catalog: w("Thư viện hiện có", "Existing library"),
                  } as Record<string, string>
                )[view] ?? w("Studio", "Studio"))}
          </span>
          <div>
            <button onClick={toggle}>{en ? "VI" : "EN"}</button>
            <button onClick={onTheme}>
              {dark ? w("Sáng", "Light") : w("Tối", "Dark")}
            </button>
          </div>
        </header>
        <ScopeLabelsProvider capabilities={capabilities}>
          <div className="studio-canvas">
            {id && access ? (
              <StudioEditorialEntry
                key={id}
                id={id}
                access={access}
                uid={user.uid}
                onDirty={setDirty}
                onBack={() => navigate("content")}
              />
            ) : view === "dsa-publishing" && access ? (
              <StudioDsaPublishing key={user.uid} uid={user.uid} access={access} />
            ) : view === "projects" ? (
              <StudioProjects
                access={access ?? null}
                management={management}
                onOpen={(id) => navigate("projects", id)}
              />
            ) : view === "interviews" &&
              management &&
              has("interview-edit", "interview-review", "interview-release") ? (
              <StudioInterviews management={management} onDirty={setDirty} />
            ) : view === "community" && has("community") ? (
              <StudioCommunity key="community" />
            ) : view === "salary" && has("salary") ? (
              <StudioCommunity key="salary" salary />
            ) : view === "support" &&
              management &&
              has("support", "support-dispatch") ? (
              <StudioSupport management={management} />
            ) : view === "site" &&
              management &&
              has("site-edit", "site-review", "site-publish") ? (
              <StudioSite management={management} onDirty={setDirty} />
            ) : view === "assets" && management && has("assets", "import") ? (
              <StudioAssets management={management} />
            ) : view === "access" && management && has("access") ? (
              <StudioAccess management={management} uid={user.uid} />
            ) : view === "catalog" && access ? (
              <StudioCatalog />
            ) : view === "overview" ? (
              <>
                {!access && <h1>{w("Tổng quan", "Overview")}</h1>}
                {!access && management && (
                  <ManagementOverview onOpen={navigate} />
                )}
                {access && (
                  <StudioOverview
                    queues={
                      management && <ManagementOverview onOpen={navigate} />
                    }
                    auditOnly={false}
                    onOpen={(id) => navigate("content", id)}
                  />
                )}
              </>
            ) : view === "audit" ? (
              management ? (
                <StudioOperations management={management} />
              ) : (
                <StudioOverview
                  auditOnly
                  onOpen={(id) => navigate("content", id)}
                />
              )
            ) : access && ["content", "review"].includes(view) ? (
              <StudioLibrary
                access={access}
                reviewOnly={view === "review"}
                onOpen={(id) => navigate("content", id)}
              />
            ) : (
              <p role="alert">
                {w(
                  "Bạn chưa có quyền mở mục này.",
                  "You do not have access to this section.",
                )}
              </p>
            )}
          </div>
        </ScopeLabelsProvider>
      </section>
    </div>
  );
}
