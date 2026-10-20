import { LoadingState } from "../components/LoadingRegion";
import { ScopeLabelsProvider } from "./components/scope-labels";
import Brand from "../components/Brand";
import type { StudioCapabilities } from "../../../../packages/domain/src/studio-management";
import { call } from "./api";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  StudioSidebar,
  StudioNavigationTools,
  type StudioDestination,
} from "./components/StudioNavigation";
import StudioModuleBoundary from "./components/StudioModuleBoundary";
import { Link, useSearchParams, useBlocker } from "react-router-dom";
import GoogleAction from "../components/GoogleAction";
import { useSession, useAccountControls } from "../session";
import { useLanguage } from "../i18n";
import type { StudioGrant } from "../../../../packages/domain/src/studio";
import { studioError } from "./api";
import { useWords } from "./ui";
import "./studio.css";
import "./studio-patterns.css";
import { growthEnabled } from "../growth/api";
const GrowthWorkspace = lazy(() => import("./growth/GrowthWorkspace"));
const StudioProjects = lazy(() => import("./StudioProjects"));
const StudioInterviews = lazy(() => import("./StudioInterviews"));
const StudioCommunity = lazy(() => import("./StudioCommunity"));
const StudioSupport = lazy(() => import("./StudioSupport"));
const StudioSite = lazy(() => import("./StudioSite"));
const StudioAssets = lazy(() => import("./StudioAssets"));
const StudioAccess = lazy(() => import("./StudioAccess"));
const StudioOperations = lazy(() => import("./StudioOperations"));
const ManagementOverview = lazy(() => import("./ManagementOverview"));
const StudioCatalog = lazy(() => import("./StudioCatalog"));
const StudioLibrary = lazy(() => import("./StudioLibrary"));
const StudioOverview = lazy(() => import("./StudioOverview"));
const StudioEditorialEntry = lazy(() => import("./StudioEditorialEntry"));
const StudioDsaPublishing = lazy(() => import("./StudioDsaPublishing"));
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
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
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
    const changed = () => setDirty(true);
    window.addEventListener("studio:saved", saved);
    window.addEventListener("studio:changed", changed);
    return () => {
      window.removeEventListener("studio:saved", saved);
      window.removeEventListener("studio:changed", changed);
    };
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
        <LoadingState
          variant="page"
          label={w("Đang mở Studio…", "Opening Studio…")}
        />
      </section>
    );
  if (!user || user.isAnonymous)
    return (
      <section className="studio-login" aria-labelledby="studio-login-brand">
        <div className="studio-login__content">
          <h1 className="studio-login__brand" id="studio-login-brand">
            <Brand />
            <span className="studio-login__label">Studio</span>
          </h1>
          <div className="studio-login__panel">
            <h2>{w("Đăng nhập vào Studio", "Sign in to Studio")}</h2>
            <p>
              {w(
                "Không gian quản lý nội dung Feedcode.",
                "Manage Feedcode content.",
              )}
              <br />
              {w(
                "Dành cho tài khoản được cấp quyền.",
                "For authorized accounts.",
              )}
            </p>
            <GoogleAction className="button studio-login__google">
              {w("Đăng nhập bằng Google", "Sign in with Google")}
            </GoogleAction>
          </div>
          <Link className="studio-login__home" to="/">
            <span aria-hidden="true">←</span>
            {w("Về Feedcode", "Back to Feedcode")}
          </Link>
        </div>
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
  const destinations: StudioDestination[] = [
    { id: "overview", label: w("Tổng quan", "Overview"), group: "home" },
    ...(growthEnabled("growth") && has("learners-read")
      ? [
          {
            id: "growth-users",
            label: w("Người dùng", "Users"),
            group: "people" as const,
          },
        ]
      : []),
    ...(growthEnabled("feedback") && has("feedback-manage")
      ? [
          {
            id: "feedback",
            label: w("Góp ý", "Feedback"),
            group: "people" as const,
          },
        ]
      : []),
    ...(access
      ? [
          {
            id: "content",
            label: w("Nội dung", "Content"),
            group: "content" as const,
          },
          {
            id: "catalog",
            label: w("Thư viện", "Library"),
            group: "content" as const,
          },
          {
            id: "review",
            label: w("Duyệt bài", "Review"),
            group: "content" as const,
          },
          {
            id: "dsa-publishing",
            label: w("Biên tập DSA", "DSA publishing"),
            group: "content" as const,
          },
        ]
      : []),
    ...(access || has("project-dispatch", "project-review")
      ? [{ id: "projects", label: "AI Builder", group: "content" as const }]
      : []),
    ...(has("interview-edit", "interview-review", "interview-release")
      ? [
          {
            id: "interviews",
            label: w("Phỏng vấn", "Interviews"),
            group: "content" as const,
          },
        ]
      : []),
    ...(has("community")
      ? [
          {
            id: "community",
            label: w("Công ty", "Companies"),
            group: "people" as const,
          },
        ]
      : []),
    ...(has("salary")
      ? [
          {
            id: "salary",
            label: w("Thu nhập", "Compensation"),
            group: "people" as const,
          },
        ]
      : []),
    ...(has("support", "support-dispatch")
      ? [
          {
            id: "support",
            label: w("Hỗ trợ", "Support"),
            group: "people" as const,
          },
        ]
      : []),
    ...(has("site-edit", "site-review", "site-publish")
      ? [
          {
            id: "site",
            label: w("Trang chủ", "Homepage"),
            group: "manage" as const,
          },
        ]
      : []),
    ...(has("assets", "import")
      ? [
          {
            id: "assets",
            label: w("Tệp & nhập liệu", "Files & imports"),
            group: "manage" as const,
          },
        ]
      : []),
    ...(has("access")
      ? [
          {
            id: "access",
            label: w("Đội ngũ", "Team"),
            group: "manage" as const,
          },
        ]
      : []),
    ...(access || management
      ? [
          {
            id: "audit",
            label: w("Hoạt động", "Activity"),
            group: "manage" as const,
          },
        ]
      : []),
  ];
  return (
    <div className="studio-shell">
      <a className="studio-skip" href="#studio-main">
        {w("Đến nội dung", "Skip to content")}
      </a>
      <StudioSidebar items={destinations} view={view} onNavigate={navigate} />
      <section
        className="studio-workspace"
        key={user.uid}
        onChangeCapture={(e) => {
          const editable = (e.target as HTMLElement).closest(
            "form:not(.studio-toolbar), [data-studio-dirty]",
          );
          // The body exposes dirty state for navigation guards; it is not an edit surface.
          if (editable && e.currentTarget.contains(editable)) setDirty(true);
        }}
      >
        <header className="studio-topbar">
          <div className="studio-breadcrumb">
            <span>Studio /</span>
            <strong>
              {id
                ? w("Biên tập", "Editor")
                : (destinations.find((item) => item.id === view)?.label ??
                  "Studio")}
            </strong>
          </div>
          <div>
            <StudioNavigationTools
              items={destinations}
              view={view}
              onNavigate={navigate}
            />
            <button onClick={toggle}>{en ? "VI" : "EN"}</button>
            <button onClick={onTheme}>
              {dark ? w("Sáng", "Light") : w("Tối", "Dark")}
            </button>
          </div>
        </header>
        <ScopeLabelsProvider capabilities={capabilities}>
          <div
            className="studio-canvas"
            data-studio-view={view}
            id="studio-main"
            tabIndex={-1}
          >
            <StudioModuleBoundary
              key={`${view}:${id ?? ""}:${user.uid}`}
              title={w("Chưa mở được mục này", "This section could not open")}
              description={w(
                "Bạn có thể mở mục khác trong menu hoặc tải lại để thử lại.",
                "Open another section from the menu, or reload to try again.",
              )}
              reloadLabel={w("Tải lại", "Reload")}
            >
              <Suspense
                fallback={
                  <LoadingState label={w("Đang mở mục…", "Opening section…")} />
                }
              >
                {id && access ? (
                  <StudioEditorialEntry
                    key={id}
                    id={id}
                    access={access}
                    uid={user.uid}
                    onDirty={setDirty}
                    onBack={() =>
                      navigate(view === "review" ? "review" : "content")
                    }
                  />
                ) : view === "feedback" &&
                  management &&
                  has("feedback-manage") &&
                  growthEnabled("feedback") ? (
                  <GrowthWorkspace
                    key={user.uid}
                    tracks={management.tracks}
                    view="feedback"
                  />
                ) : view === "growth-users" &&
                  management &&
                  has("learners-read") &&
                  growthEnabled("growth") ? (
                  <GrowthWorkspace
                    key={user.uid}
                    tracks={management.tracks}
                    view="users"
                  />
                ) : view === "dsa-publishing" && access ? (
                  <StudioDsaPublishing
                    key={user.uid}
                    uid={user.uid}
                    access={access}
                  />
                ) : view === "projects" &&
                  (access || has("project-dispatch", "project-review")) ? (
                  <StudioProjects
                    access={access ?? null}
                    management={management}
                    onOpen={(id) => navigate("projects", id)}
                  />
                ) : view === "interviews" &&
                  management &&
                  has(
                    "interview-edit",
                    "interview-review",
                    "interview-release",
                  ) ? (
                  <StudioInterviews
                    management={management}
                    onDirty={setDirty}
                  />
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
                ) : view === "assets" &&
                  management &&
                  has("assets", "import") ? (
                  <StudioAssets management={management} />
                ) : view === "access" && management && has("access") ? (
                  <StudioAccess management={management} uid={user.uid} />
                ) : view === "catalog" && access ? (
                  <StudioCatalog allowedTracks={access.tracks} />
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
                    {management &&
                      has("growth-read") &&
                      growthEnabled("growth") && (
                        <details
                          className="studio-insights"
                          onToggle={(e) =>
                            setAnalyticsOpen(e.currentTarget.open)
                          }
                        >
                          <summary>{w("Thống kê", "Analytics")}</summary>
                          {analyticsOpen && (
                            <GrowthWorkspace
                              key={user.uid}
                              tracks={management.tracks}
                              canReadLearners={has("learners-read")}
                            />
                          )}
                        </details>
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
                    onOpen={(id) => navigate(view, id)}
                  />
                ) : (
                  <p role="alert">
                    {w(
                      "Bạn chưa có quyền mở mục này.",
                      "You do not have access to this section.",
                    )}
                  </p>
                )}
              </Suspense>
            </StudioModuleBoundary>
          </div>
        </ScopeLabelsProvider>
      </section>
    </div>
  );
}
