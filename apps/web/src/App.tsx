import SeoHead from "./components/SeoHead";
import DiscoveryGuide, { DiscoveryOverview } from "./seo/DiscoveryContent";
import { LoadingRegion, LoadingState } from "./components/LoadingRegion";
import AnalyticsController from "./components/AnalyticsController";
import AnalyticsConsent from "./components/AnalyticsConsent";
import { ToastProvider } from "./hooks/useToastNotice";
import OneTapController from "./components/OneTapController";
import { lazy as reactLazy, Suspense, useEffect, useState } from "react";
import { createRouteLoading, useRouteLoading } from "./components/route-loading";
import {
  createBrowserRouter,
  RouterProvider,
  Link,
  Route,
  Routes,
  useLocation,
  matchPath,
} from "react-router-dom";
import { SiteHeader, SiteFooter } from "./components/SiteChrome";
import DsaRoadmap from "./features/DsaRoadmap";
import Homepage from "./features/Homepage";
import Roadmap from "./features/Roadmap";
import Assistant from "./features/Assistant";
import LearnerLayout from "./features/learner/LearnerLayout";
import { SessionProvider } from "./session";
import { LanguageProvider, useLanguage, text } from "./i18n";
const routeChunks = createRouteLoading();
const lazy: typeof reactLazy = (load) =>
  reactLazy(() => routeChunks.load(router.state.location.pathname, load));
const Companies = lazy(() => import("./features/Companies")),
  CompanyDetail = lazy(() => import("./features/CompanyDetail")),
  Salaries = lazy(() => import("./features/Salaries")),
  CommunityContributions = lazy(
    () => import("./features/CommunityContributions"),
  ),
  CommunityModeration = lazy(() => import("./features/CommunityModeration"));
const Projects = lazy(() => import("./features/Projects")),
  ProjectDetail = lazy(() =>
    import("./features/Projects").then((m) => ({ default: m.ProjectDetail })),
  ),
  InterviewWorkspace = lazy(() =>
    import("./studio/LearnerStudio").then((m) => ({
      default: m.InterviewWorkspace,
    })),
  ),
  RedeemAccess = lazy(() =>
    import("./studio/LearnerStudio").then((m) => ({ default: m.RedeemAccess })),
  ),
  PublishedRoute = lazy(() =>
    import("./studio/PublicContent").then((m) => ({
      default: m.PublishedRoute,
    })),
  ),
  PublishedVersion = lazy(() =>
    import("./studio/PublicContent").then((m) => ({
      default: m.PublishedVersion,
    })),
  ),
  PublishedCatalogLinks = lazy(() =>
    import("./studio/PublicContent").then((m) => ({
      default: m.PublishedCatalogLinks,
    })),
  );
const Studio = lazy(() => import("./studio/Studio"));
const Practice = lazy(() => import("./features/Practice")),
  Account = lazy(() => import("./features/Account")),
  Progress = lazy(() => import("./features/Progress")),
  Lesson = lazy(() => import("./features/Lesson"));
function Pending({ type }: { type: string }) {
  const { t } = useLanguage();
  const title: Record<string, { vi: string; en: string }> = {
    projects: text("Dự án & bài thực hành", "Projects & Labs"),
    companies: text("Đánh giá công ty", "Company Reviews"),
    salaries: text("Chia sẻ thu nhập", "Salary Sharing"),
    "interview-board": text("Phòng phỏng vấn", "Interview Board"),
    org: text("Tổ chức", "Organization"),
    admin: text("Quản trị", "Admin Console"),
  };
  return (
    <section className="narrow">
      {type !== "404" && (
        <p className="eyebrow">{t(text("Sắp ra mắt", "Coming soon"))}</p>
      )}
      <h1>
        {t(title[type] ?? text("Không tìm thấy trang", "Page not found"))}
      </h1>
      <Link to="/roadmaps/dsa">
        {t(text("Xem lộ trình DSA", "View DSA roadmap"))}
      </Link>
    </section>
  );
}
function Shell() {
  const routePending = useRouteLoading(router, routeChunks);
  const { t } = useLanguage();
  const [dark, setDark] = useState(() => {
    try {
      const savedTheme = localStorage.getItem("satsuniccode.theme");
      return savedTheme === null || savedTheme === "dark";
    } catch {
      return true;
    }
  });
  const location = useLocation();
  const isStudio =
    location.pathname.startsWith("/studio") || location.pathname === "/admin";
  const isCodeWorkspace = !!matchPath(
    "/practice/:challengeSlug",
    location.pathname,
  );
  const isLearnerRoute =
    [
      "/account",
      "/progress",
      "/account/saved",
      "/account/submissions",
      "/settings",
    ].includes(location.pathname) ||
    (location.pathname.startsWith("/account/") &&
      location.pathname !== "/account/access");
  useEffect(() => {
    document.body.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("satsuniccode.theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);
  return (
    <div
      className={`${dark ? "app dark" : "app"}${location.pathname === "/" ? " has-assistant" : ""}`}
    >
      <a className="skip" href="#main">
        {t(text("Đến nội dung chính", "Skip to content"))}
      </a>
      <AnalyticsController />
      <OneTapController />
      {!isCodeWorkspace && !isStudio && (
        <SiteHeader dark={dark} onTheme={() => setDark((x) => !x)} />
      )}
      <LoadingRegion loading={routePending} variant="page">
        <main id="main">
          <Suspense
            fallback={<LoadingState variant="page" label={t(text("Đang tải…", "Loading…"))} />}
          >
            <div
              key={isLearnerRoute ? "learner" : location.pathname}
              className={isLearnerRoute ? "learner-route" : "page-transition"}
              data-workspace={isCodeWorkspace || undefined}
            >
              <Routes>
                <Route path="/" element={<Homepage />} />
                <Route
                  path="/roadmaps"
                  element={
                    <>
                      <DsaRoadmap />
                      <PublishedCatalogLinks kind="roadmap" />
                    </>
                  }
                />
                <Route path="/roadmaps/dsa" element={<DsaRoadmap />} />
                <Route
                  path="/roadmaps/:trackSlug"
                  element={
                    <PublishedRoute kind="roadmap" fallback={<Roadmap />} />
                  }
                />
                <Route
                  path="/practice"
                  element={
                    <>
                      <Practice />
                      <PublishedCatalogLinks kind="challenge" />
                    </>
                  }
                />
                <Route
                  path="/practice/:challengeSlug"
                  element={
                    <PublishedRoute kind="challenge" fallback={<Practice />} />
                  }
                />
                <Route
                  path="/learn/:lessonSlug"
                  element={<PublishedRoute kind="lesson" fallback={<Lesson />} />}
                />
                <Route
                  path="/published/:versionKey"
                  element={<PublishedVersion />}
                />
                <Route
                  path="/studio"
                  element={
                    <Studio dark={dark} onTheme={() => setDark((x) => !x)} />
                  }
                />
                <Route element={<LearnerLayout />}>
                  <Route
                    path="/settings"
                    element={
                      <Account dark={dark} onTheme={() => setDark((x) => !x)} />
                    }
                  />
                  <Route
                    path="/account/*"
                    element={
                      <Account dark={dark} onTheme={() => setDark((x) => !x)} />
                    }
                  />
                  <Route path="/progress" element={<Progress />} />
                </Route>
                <Route path="/projects" element={<Projects />} />
                <Route path="/guides/ai-builder/:stage" element={<DiscoveryGuide />} />
                <Route
                  path="/projects/:projectSlug"
                  element={<ProjectDetail />}
                />
                <Route path="/interview-board" element={<InterviewWorkspace />} />
                <Route path="/org" element={<InterviewWorkspace />} />
                <Route
                  path="/admin"
                  element={
                    <Studio dark={dark} onTheme={() => setDark((x) => !x)} />
                  }
                />
                <Route path="/account/access" element={<RedeemAccess />} />
                <Route path="/companies" element={<Companies />} />
                <Route path="/companies/:companyId" element={<CompanyDetail />} />
                <Route path="/salaries" element={<Salaries />} />
                <Route
                  path="/community/contributions"
                  element={<CommunityContributions />}
                />
                <Route
                  path="/community/moderation"
                  element={<CommunityModeration />}
                />
                {[].map((x) => (
                  <Route key={x} path={`/${x}`} element={<Pending type={x} />} />
                ))}
                <Route path="*" element={<Pending type="404" />} />
              </Routes>
              <DiscoveryOverview />
            </div>
          </Suspense>
        </main>
      </LoadingRegion>
      {!isCodeWorkspace && !isStudio && <SiteFooter />}
      {!isStudio && <AnalyticsConsent />}
      {!isCodeWorkspace && !isStudio && (
        <Assistant
          collapsed={location.pathname !== "/"}
          routeKey={location.pathname}
        />
      )}
    </div>
  );
}
function PageFailure() {
  const vi = document.documentElement.lang === "vi";
  return (
    <main className="narrow">
      <h1>{vi ? "Chưa mở được trang" : "This page could not be opened"}</h1>
      <p>
        {vi
          ? "Tải lại trang để thử kết nối lại."
          : "Reload the page to try again."}
      </p>
      <button onClick={() => window.location.reload()}>
        {vi ? "Tải lại" : "Reload"}
      </button>
      <a href="/">{vi ? "Về trang chủ" : "Home"}</a>
    </main>
  );
}
const router = createBrowserRouter([
  {
    path: "*",
    errorElement: <PageFailure />,
    element: (
      <LanguageProvider>
        <ToastProvider>
          <SessionProvider>
            <SeoHead><Shell /></SeoHead>
          </SessionProvider>
        </ToastProvider>
      </LanguageProvider>
    ),
  },
]);
export default function App() {
  return <RouterProvider router={router} />;
}
