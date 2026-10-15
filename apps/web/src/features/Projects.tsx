import { LoadingState } from "../components/LoadingRegion";
import { usePublicationLocale } from "../studio/components/publication-locale";
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { doc, getDocFromServer } from "firebase/firestore";
import { useParams } from "react-router-dom";
import { LocaleLink as Link } from "../seo/LocaleLink";
import { db } from "../firebase";
import { useSession } from "../session";
import {
  publicationKey,
  parseStudioPublication,
  type StudioPublication,
} from "../../../../packages/domain/src/studio";
import {
  legacyProjectWorkId,
  resolveProjectWorkIdentity,
  type ProjectWork,
  type ProjectAttempt,
  type ProjectReviewRecord,
} from "../../../../packages/domain/src/studio-projects";
import type { StudioAsset } from "../../../../packages/domain/src/studio-management";
import { PublishedCatalogLinks } from "../studio/PublicContent";
import ContentView from "../studio/ContentView";
import { Field, useWords } from "../studio/ui";
import {
  useCommand,
  useResource,
  ResourceState,
  commandId,
  type Page,
  Pager,
  useCursor,
} from "../studio/components/Management";
import { useUnsaved } from "../studio/components/useUnsaved";
import { AssetUpload } from "../studio/StudioAssets";
import { call, studioError, studioReadError } from "../studio/api";
import "../studio/studio.css";
import "./Projects.css";
const AiBuilderRoadmap = lazy(async () => {
  const module = await import("./AiBuilderRoadmap");
  if (!import.meta.env.DEV && !builderStylesReady())
    throw new Error("AI Builder stylesheet unavailable");
  return module;
});
// Reuse the loaded component on later route visits; its state stays local.
let recoveredBuilder: typeof AiBuilderRoadmap | undefined;
class BuilderBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function builderAssetUrl(href: string, kind: "js" | "css"): URL | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const extension = /^\/assets\/AiBuilderRoadmap-[\w-]+\.(js|css)$/.exec(
    url.pathname,
  )?.[1];
  return ["http:", "https:"].includes(url.protocol) &&
    url.origin === window.location.origin &&
    !url.username &&
    !url.password &&
    extension === kind
    ? url
    : null;
}
function builderRetryUrl(): URL | null {
  if (import.meta.env.DEV)
    return new URL("./AiBuilderRoadmap.tsx", import.meta.url);
  for (const link of document.querySelectorAll<HTMLLinkElement>(
    'link[rel="modulepreload"]',
  )) {
    const url = builderAssetUrl(link.href, "js");
    if (url) return url;
  }
  return null;
}
function builderStylesReady(): boolean {
  // Test the actual feature rule; WebKit can retain an empty failed stylesheet.
  const probe = document.createElement("div");
  probe.hidden = true;
  probe.className = "ai-builder";
  probe.setAttribute("aria-hidden", "true");
  const map = document.createElement("div");
  map.className = "ab-map";
  probe.appendChild(map);
  document.body.appendChild(probe);
  try {
    return getComputedStyle(map).position === "relative";
  } finally {
    probe.remove();
  }
}
function reloadBuilderStyles(nonce: string): Promise<void> {
  const link = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
  ).find((candidate) => builderAssetUrl(candidate.href, "css"));
  if (!link)
    return Promise.reject(new Error("AI Builder stylesheet unavailable"));
  const url = builderAssetUrl(link.href, "css")!;
  url.search = "";
  url.hash = "";
  url.searchParams.set("ab-retry", nonce);
  return new Promise<void>((resolve, reject) => {
    const fresh = link.cloneNode(false) as HTMLLinkElement;
    fresh.href = url.href;
    let settled = false;
    const timer = window.setTimeout(() => finish(false), 5000);
    function finish(ok: boolean) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fresh.onload = fresh.onerror = null;
      if (ok) {
        link!.remove();
        resolve();
      } else {
        fresh.remove();
        reject(new Error("Could not reload AI Builder stylesheet"));
      }
    }
    fresh.onload = () => finish(true);
    fresh.onerror = () => finish(false);
    try {
      document.head.appendChild(fresh);
    } catch {
      finish(false);
    }
  });
}
function BuilderLoadFailure({
  attempt,
  onRetry,
}: {
  attempt: number;
  onRetry: (url: URL) => void;
}) {
  const { w } = useWords();
  // Limit module-map entries and keep every retry an explicit user action.
  const url = attempt < 3 ? builderRetryUrl() : null;
  return (
    <section className="narrow" role="alert">
      <h1>{w("Chưa tải được AI Builder", "Could not load AI Builder")}</h1>
      <p>
        {url
          ? w(
              "Kiểm tra kết nối rồi thử lại.",
              "Check your connection and try again.",
            )
          : w(
              "Vẫn chưa tải được. Thử tải lại trang.",
              "Still unable to load. Try reloading the page.",
            )}
      </p>
      <button
        type="button"
        onClick={() => (url ? onRetry(url) : window.location.reload())}
      >
        {url
          ? w("Thử tải lại AI Builder", "Retry AI Builder")
          : w("Tải lại trang", "Reload page")}
      </button>
    </section>
  );
}
export default function Projects() {
  const { w } = useWords();
  const [Roadmap, setRoadmap] = useState(
    () => recoveredBuilder ?? AiBuilderRoadmap,
  );
  const [attempt, setAttempt] = useState(0);
  function retryBuilder(url: URL) {
    url.search = "";
    url.hash = "";
    const nonce = crypto.randomUUID();
    url.searchParams.set("ab-retry", nonce);
    const RetryRoadmap = lazy(
      async (): Promise<typeof import("./AiBuilderRoadmap")> => {
        if (!import.meta.env.DEV && !builderStylesReady())
          await reloadBuilderStyles(nonce);
        const module = await import(/* @vite-ignore */ url.href);
        if (!import.meta.env.DEV && !builderStylesReady())
          throw new Error("AI Builder stylesheet unavailable");
        recoveredBuilder = RetryRoadmap;
        return module;
      },
    );
    setRoadmap(() => RetryRoadmap);
    setAttempt((value) => value + 1);
  }
  return (
    <>
      <BuilderBoundary
        key={attempt}
        fallback={
          <BuilderLoadFailure attempt={attempt} onRetry={retryBuilder} />
        }
      >
        <Suspense
          fallback={
            <LoadingState label={w("Đang tải AI Builder…", "Loading AI Builder…")} />
          }
        >
          <Roadmap />
        </Suspense>
      </BuilderBoundary>
      <section
        id="existing-projects"
        className="ab-existing projects-library"
        aria-labelledby="existing-projects-title"
      >
        <h2 id="existing-projects-title">
          {w("Dự án & bài thực hành", "Projects & labs")}
        </h2>
        <p>
          {w(
            "Làm theo từng mốc, nộp minh chứng và nhận phản hồi.",
            "Work through milestones, submit evidence and receive feedback.",
          )}
        </p>
        <div className="projects-library-grid">
          <PublishedCatalogLinks kind="project" embedded />
          <PublishedCatalogLinks kind="lab" embedded />
        </div>
      </section>
    </>
  );
}
export function ProjectDetail() {
  const { projectSlug = "" } = useParams(),
    { w, en } = useWords(),
    locale = usePublicationLocale(),
    [publication, setPublication] = useState<StudioPublication | null>(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    setPublication(undefined);
    setError("");
    void Promise.all(
      ["project", "lab"].map((kind) =>
        getDocFromServer(
          doc(
            db,
            "publicStudioContent",
            publicationKey({
              kind: kind as "project" | "lab",
              slug: projectSlug,
              locale,
            }),
          ),
        ),
      ),
    )
      .then((rows) => {
        if (alive)
          setPublication(
            rows.find((r) => r.exists()) ? parseStudioPublication(rows.find((r) => r.exists())!.data(), undefined, rows.find((r) => r.exists())!.id) : null,
          );
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      });
    return () => {
      alive = false;
    };
  }, [projectSlug, locale, retry, en]);
  return (
    <section className="narrow studio-public">
      <Link to="/projects">{w("← Dự án", "← Projects")}</Link>
      {error ? (
        <p role="alert">
          {error}
          <button onClick={() => setRetry((n) => n + 1)}>
            {w("Thử lại", "Retry")}
          </button>
        </p>
      ) : publication === undefined ? (
        <LoadingState label={w("Đang tải…", "Loading…")} />
      ) : !publication ? (
        <h1>{w("Không tìm thấy dự án", "Project not found")}</h1>
      ) : (
        <>
          <ContentView input={publication.input} publication={publication} />
          <ProjectWorkPanel
            key={`${publication.id}-${publication.revision}`}
            publication={publication}
          />
        </>
      )}
    </section>
  );
}
export function ProjectWorkPanel({
  publication,
}: {
  publication: StudioPublication;
}) {
  const user = useSession();
  if (!user || user.isAnonymous)
    return <Link to="/account">Đăng nhập / Sign in</Link>;
  const key = JSON.stringify([user.uid, publication.id, publication.revision]);
  return publication.id.length <= 60 ? (
    <OwnProject
      key={key}
      publication={publication}
      id={legacyProjectWorkId(publication)}
    />
  ) : (
    <LongProjectWork key={key} publication={publication} />
  );
}
interface WorkDetail {
  work: ProjectWork;
  items: (ProjectAttempt & { review: ProjectReviewRecord | null })[];
  cursor: string | null;
  evidence: { outcome: string; skill: string }[];
}
function LongProjectWork({ publication }: { publication: StudioPublication }) {
  const { w, en } = useWords(),
    [resolved, setResolved] = useState<{
      id: string;
      detail: WorkDetail | null;
    }>(),
    [error, setError] = useState<unknown>(),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(undefined);
    void resolveProjectWorkIdentity(publication, async (id) => {
      try {
        return await call<WorkDetail>("getOwnProjectWork", { id });
      } catch (e) {
        if ((e as { code?: unknown })?.code === "functions/not-found")
          return null;
        throw e;
      }
    })
      .then((value) => {
        if (alive) setResolved(value);
      })
      .catch((e) => {
        if (alive) setError(e);
      });
    return () => {
      alive = false;
    };
  }, [publication.id, publication.revision, retry]);
  if (resolved)
    return (
      <OwnProject
        publication={publication}
        id={resolved.id}
        initialDetail={resolved.detail}
      />
    );
  return (
    <section className="studio-panel">
      <h2>{w("Bài làm của bạn", "Your work")}</h2>
      {error ? (
        <p role="alert">
          {studioReadError(error, en)}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            {w("Thử lại", "Retry")}
          </button>
        </p>
      ) : (
        <LoadingState label={w("Đang tải bài làm…", "Loading your work…")} />
      )}
    </section>
  );
}
function OwnProject({
  publication: p,
  id,
  initialDetail,
}: {
  publication: StudioPublication;
  id: string;
  initialDetail?: WorkDetail | null;
}) {
  const { w, en } = useWords(),
    definition = p.input.project!,
    a = useCommand(),
    pages = useCursor(),
    [detail, setDetail] = useState<WorkDetail | null>(),
    [identityFailed, setIdentityFailed] = useState(false),
    [error, setError] = useState(""),
    [reload, setReload] = useState(0),
    [loadedHistoryKey, setLoadedHistoryKey] = useState<string>(),
    [milestones, setMilestones] = useState<string[]>([]),
    [evidence, setEvidence] = useState<Record<string, string>>({}),
    [repository, setRepository] = useState(""),
    [commit, setCommit] = useState(""),
    [assets, setAssets] = useState<StudioAsset[]>([]),
    [uploadBusy, setUploadBusy] = useState(false),
    [uploadDirty, setUploadDirty] = useState(false);
  const initializedWork = useRef<string | null>(null);
  const historyKey = JSON.stringify([id, reload, en, pages.cursor]);
  const historyPending = loadedHistoryKey !== historyKey;
  useUnsaved(
    uploadDirty ||
      uploadBusy ||
      repository !== "" ||
      commit !== "" ||
      assets.length > 0 ||
      Object.values(evidence).some(Boolean) ||
      (!!detail &&
        JSON.stringify([...milestones].sort()) !==
          JSON.stringify([...detail.work.milestoneIds].sort())),
  );
  useEffect(() => {
    let alive = true;
    setError("");
    const load =
      initialDetail !== undefined && reload === 0 && !pages.cursor
        ? Promise.resolve(initialDetail)
        : call<WorkDetail>("getOwnProjectWork", {
            id,
            ...(pages.cursor ? { cursor: pages.cursor } : {}),
          });
    void load
      .then((v) => {
        if (
          v &&
          (v.work.id !== id || v.work.versionKey !== `${p.id}--${p.revision}`)
        ) {
          if (alive) setIdentityFailed(true);
          throw new Error("Project work identity mismatch");
        }
        if (alive) {
          setIdentityFailed(false);
          setDetail(v);
          setLoadedHistoryKey(historyKey);
          if (v && initializedWork.current !== id) {
            initializedWork.current = id;
            setMilestones(v.work.milestoneIds);
          }
        }
      })
      .catch((e) => {
        if (!alive) return;
        if ((e as { code?: unknown })?.code === "functions/not-found") {
          setIdentityFailed(false);
          setDetail(null);
        } else setError(studioReadError(e, en));
      });
    return () => {
      alive = false;
    };
  }, [
    id,
    p.id,
    p.revision,
    initialDetail,
    reload,
    en,
    pages.cursor,
    historyKey,
  ]);
  const refresh = () => setReload((n) => n + 1);
  function execute(action: string, extra: Record<string, unknown> = {}) {
    void a.execute(
      "changeOwnProjectWork",
      {
        requestId: commandId(),
        id,
        expectedRevision: detail?.work.revision ?? 0,
        action,
        ...extra,
      },
      () => {
        if (action === "save") setMilestones(extra.milestoneIds as string[]);
        if (action === "submit") {
          setRepository("");
          setCommit("");
          setEvidence({});
          setAssets([]);
        }
        refresh();
      },
    );
  }
  return (
    <section className="studio-panel">
      <h2>{w("Bài làm của bạn", "Your work")}</h2>
      {error && (
        <p role="alert">
          {error}
          <button onClick={refresh}>{w("Thử lại", "Retry")}</button>
        </p>
      )}
      {identityFailed || detail === undefined ? (
        !error && (
          <LoadingState label={w("Đang tải bài làm…", "Loading your work…")} />
        )
      ) : detail === null ? (
        <button
          disabled={a.busy}
          onClick={() =>
            execute("begin", { versionKey: `${p.id}--${p.revision}` })
          }
        >
          {w("Bắt đầu dự án", "Start project")}
        </button>
      ) : (
        <>
          <p>
            {w(
              "Bạn tự đánh dấu tiến độ theo từng mốc. Kết quả được chấm sẽ hiển thị riêng.",
              "Milestone checkmarks are self-reported progress. Reviewed outcomes appear separately.",
            )}
          </p>
          {definition.milestones.map((m) => (
            <label className="studio-check" key={m.id}>
              <input
                type="checkbox"
                disabled={a.busy}
                checked={milestones.includes(m.id)}
                onChange={(e) =>
                  setMilestones((old) =>
                    e.target.checked
                      ? [...old, m.id]
                      : old.filter((x) => x !== m.id),
                  )
                }
              />
              {m.title}
            </label>
          ))}
          <button
            disabled={a.busy}
            onClick={() => execute("save", { milestoneIds: milestones })}
          >
            {w("Lưu tiến độ", "Save progress")}
          </button>
          <details>
            <summary>{w("Nộp bài / nộp lại", "Submit / resubmit")}</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (uploadBusy || a.busy) return;
                execute("submit", {
                  milestoneIds: milestones,
                  submission: {
                    repository,
                    commit,
                    milestones: definition.milestones.map((m) => ({
                      id: m.id,
                      evidence: evidence[m.id] ?? "",
                    })),
                    assetIds: assets.map((x) => x.id),
                  },
                });
              }}
            >
              <fieldset disabled={a.busy}>
                <Field
                  label={w(
                    "Repo bài làm (HTTPS)",
                    "Submission repository (HTTPS)",
                  )}
                >
                  <input
                    required
                    type="url"
                    value={repository}
                    onChange={(e) => setRepository(e.target.value)}
                  />
                </Field>
                <Field
                  label={w("Mã commit đầy đủ", "Full commit hash")}
                  hint={w("40 hoặc 64 ký tự hex.", "40 or 64 hex characters.")}
                >
                  <input
                    required
                    pattern="(?:[a-f0-9]{40}|[a-f0-9]{64})"
                    value={commit}
                    onChange={(e) => setCommit(e.target.value)}
                  />
                </Field>
                {definition.milestones.map((m) => (
                  <Field key={m.id} label={m.title}>
                    <textarea
                      required
                      maxLength={2000}
                      value={evidence[m.id] ?? ""}
                      onChange={(e) =>
                        setEvidence((old) => ({
                          ...old,
                          [m.id]: e.target.value,
                        }))
                      }
                    />
                  </Field>
                ))}
                <h3>{w("Tệp minh chứng đã kiểm tra", "Verified artifacts")}</h3>
                {assets.map((x) => (
                  <p key={x.id}>
                    {x.name}{" "}
                    <button
                      type="button"
                      onClick={() =>
                        setAssets((old) => old.filter((a) => a.id !== x.id))
                      }
                    >
                      {w("Bỏ", "Remove")}
                    </button>
                  </p>
                ))}
                <button
                  disabled={
                    uploadBusy ||
                    (definition.outcomes.some((o) => o.requiresArtifact) &&
                      !assets.length)
                  }
                >
                  {w("Nộp bài", "Submit work")}
                </button>
              </fieldset>
            </form>
            <AssetUpload
              disabled={a.busy}
              onBusyChange={setUploadBusy}
              onDirtyChange={setUploadDirty}
              onReady={(asset) => setAssets((old) => [...old, asset])}
            />
          </details>
          <h3>{w("Lần nộp & phản hồi", "Submissions & feedback")}</h3>
          <ResourceState
            error=""
            loading={historyPending && !error}
            reload={refresh}
          />
          {detail.items.map((attempt) => (
            <details key={attempt.id}>
              <summary>
                {new Date(attempt.atMs).toLocaleString(en ? "en-US" : "vi-VN")}{" "}
                ·{" "}
                {attempt.status === "reviewed"
                  ? w("Đã chấm", "Reviewed")
                  : attempt.status === "assigned"
                    ? w("Đang chấm", "Assigned")
                    : w("Đã nộp", "Submitted")}
              </summary>
              <p>
                {attempt.review?.feedback ??
                  w("Chưa có phản hồi.", "No feedback yet.")}
              </p>
              {attempt.review?.results.map((r) => (
                <p key={r.id}>
                  {definition.criteria.find((c) => c.id === r.id)?.title}:{" "}
                  {r.result === "met"
                    ? w("Đạt", "Met")
                    : r.result === "partial"
                      ? w("Đạt một phần", "Partially met")
                      : r.result === "not-met"
                        ? w("Chưa đạt", "Not met")
                        : w("Chưa quan sát được", "Not observed")}{" "}
                  — {r.feedback}
                </p>
              ))}
            </details>
          ))}
          <Pager
            cursor={detail.cursor}
            canBack={pages.canBack}
            disabled={historyPending}
            onBack={pages.back}
            onNext={() => pages.next(detail.cursor)}
          />
          <h3>{w("Kết quả đã được chấm", "Outcomes verified by review")}</h3>
          {detail.evidence.length ? (
            detail.evidence.map((e) => (
              <p key={e.outcome}>
                {definition.milestones.find(
                  (m) =>
                    m.id ===
                    definition.outcomes.find((o) => o.id === e.outcome)
                      ?.milestoneId,
                )?.title ?? e.outcome}{" "}
                · {e.skill}
              </p>
            ))
          ) : (
            <p>
              {w(
                "Chưa có kết quả đạt được ghi nhận.",
                "No attained outcomes have been recorded.",
              )}
            </p>
          )}
        </>
      )}
      {a.messages}
    </section>
  );
}
export function OwnProjectLinks() {
  const { w } = useWords(),
    pages = useCursor(),
    r = useResource<Page<ProjectWork>>("listOwnProjectWork", {
      ...(pages.cursor ? { cursor: pages.cursor } : {}),
    });
  return (
    <section>
      <h2>{w("Dự án của bạn", "Your projects")}</h2>
      <ResourceState error={r.error} loading={!r.value} reload={r.reload} />
      {r.value?.items.map((p) => (
        <p key={p.id}>
          <Link to={`/published/${p.versionKey}`}>{p.title}</Link>
        </p>
      ))}
      <Pager
        cursor={r.value?.cursor ?? null}
        canBack={pages.canBack}
        onBack={pages.back}
        onNext={() => pages.next(r.value?.cursor ?? null)}
      />
    </section>
  );
}
