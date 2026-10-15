import { LoadingRegion, LoadingState } from "../components/LoadingRegion";
import { usePublicationLocale } from "./components/publication-locale";
import Brand from "../components/Brand";
import { catalogRequest, catalogAccessDenied } from "./catalog-request";
import { ProjectWorkPanel } from "../features/Projects";
import { RoadmapProgress } from "./LearnerStudio";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  query,
  where,
  orderBy,
  startAfter,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { doc as liteDoc, getDoc as getImmutableDoc } from "firebase/firestore/lite";
import { useParams } from "react-router-dom";
import { NavigationLink as Link } from "../components/NavigationLink";
import { db, litePublicDb } from "../firebase";
import { useLanguage, text } from "../i18n";
import {
  parseStudioPublication,
  parseStudioPublicationPage,
  publicationKey,
  reservedStudioSlugs,
  type StudioInput,
  type StudioPublication,
} from "../../../../packages/domain/src/studio";
import PublishedChallengeWorkspace from "../features/workspace/PublishedChallengeWorkspace";
import PublishedDsaReader from "../features/workspace/PublishedDsaReader";
import { parseDsaPublication } from "../../../../packages/domain/src/studio-dsa";
import ContentView, { contentPath } from "./ContentView";
import "./studio.css";
export function PublishedRoute({
  kind,
  fallback,
}: {
  kind: StudioInput["kind"];
  fallback: ReactNode;
}) {
  const params = useParams(),
    slug =
      params.lessonSlug ??
      params.challengeSlug ??
      params.trackSlug ??
      params.projectSlug ??
      "";
  if (reservedStudioSlugs.has(slug)) return <>{fallback}</>;
  if (kind === "challenge") return <PublishedDsaReader key={slug} slug={slug}
    absent={<PublicationReader kind={kind} slug={slug} fallback={fallback}/>}/>;
  return (
    <PublicationReader
      key={`${kind}-${slug}`}
      kind={kind}
      slug={slug}
      fallback={fallback}
    />
  );
}
export function PublishedVersion() {
  const { versionKey = "" } = useParams();
  return <PublicationReader key={versionKey} versionKey={versionKey} />;
}
function PublicationReader({
  kind,
  slug,
  versionKey,
  fallback,
}: {
  kind?: StudioInput["kind"];
  slug?: string;
  versionKey?: string;
  fallback?: ReactNode;
}) {
  const { t } = useLanguage();
  const lang = usePublicationLocale();
  const [value, setValue] = useState<StudioPublication | null | undefined>(),
    [invalid, setInvalid] = useState(false),
    [failed, setFailed] = useState(false),
    [retry, setRetry] = useState(0);
  const [dsaVersion, setDsaVersion] = useState<{ key: string; slug: string; revision: string }>();
  useEffect(() => {
    let alive = true;
    setValue(undefined);
    setFailed(false);
    setInvalid(false);
    setDsaVersion(undefined);
    const key =
      versionKey ?? publicationKey({ kind: kind!, slug: slug!, locale: lang });
    if (!/^[a-zA-Z0-9-]{1,200}$/.test(key)) {
      setValue(null);
      return;
    }
    // Immutable version reads are server-only REST, without a persistent Listen channel.
    const read = versionKey
      ? getImmutableDoc(liteDoc(litePublicDb, "publicStudioVersions", key))
      : getDocFromServer(doc(db, "publicStudioContent", key));
    void read
      .then((s) => {
        if (!alive) return;
        try {
          const raw = s.exists() ? s.data() : undefined;
          if (versionKey && raw?.input?.format === "studio-dsa-bound-v1") {
            const published = parseDsaPublication(raw, versionKey);
            setDsaVersion({key:versionKey,slug:published.input.binding.slug,revision:published.input.binding.revision});
            return;
          }
          setValue(
            s.exists()
              ? parseStudioPublication(
                  s.data(),
                  versionKey,
                  versionKey ? undefined : key,
                )
              : null,
          );
        } catch {
          setInvalid(true);
        }
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [kind, slug, versionKey, lang, retry]);
  if (versionKey && dsaVersion?.key === versionKey) return <PublishedDsaReader
    key={versionKey} slug={dsaVersion.slug} revision={dsaVersion.revision} versionKey={versionKey}/>;
  if (invalid)
    return (
      <section className="narrow">
        <h1>{t(text("Nội dung không hợp lệ", "Content is invalid"))}</h1>
        <p>
          {t(
            text(
              "Chưa thể hiển thị nội dung này. Hãy chọn nội dung khác.",
              "This content cannot be displayed. Choose other content.",
            ),
          )}
        </p>
        <Link to="/">{t(text("Về trang chủ", "Back to home"))}</Link>
      </section>
    );
  if (failed)
    return (
      <section className="narrow">
        <h1>
          {t(text("Chưa tải được nội dung", "Content could not be loaded"))}
        </h1>
        <button onClick={() => setRetry((x) => x + 1)}>
          {t(text("Thử lại", "Retry"))}
        </button>
      </section>
    );
  if (value === undefined)
    return (
      <LoadingState variant="page" label={t(text("Đang tải nội dung…", "Loading content…"))} />
    );
  if (!value)
    return (
      <>
        {fallback ?? (
          <h1>{t(text("Không tìm thấy nội dung", "Content not found"))}</h1>
        )}
      </>
    );
  return (
    <div className="narrow studio-public">
      <nav
        className="studio-reader-nav"
        aria-label={t(text("Điều hướng nội dung", "Content navigation"))}
      >
        <Link className="brand" to="/"><Brand /></Link>
        {value.input.kind !== "challenge" && <Link to="/roadmaps">
          {t(
            text("← Lộ trình", "← Roadmaps"),
          )}
        </Link>}
      </nav>
      <ContentView
        input={value.input}
        publication={value}
        workspace={
          value.input.kind === "challenge" && value.input.track === "dsa"
        }
      />
      {value.input.kind === "challenge" && value.input.track === "dsa" && (
        <PublishedChallengeWorkspace
          key={`${value.id}--${value.revision}`}
          publication={value}
        />
      )}
      {value.input.project && <ProjectWorkPanel publication={value} />}
      {value.input.kind === "roadmap" && (
        <RoadmapProgress publication={value} />
      )}
    </div>
  );
}
export function PublishedCatalogLinks({
  kind,
  embedded = false,
}: {
  kind: StudioInput["kind"];
  embedded?: boolean;
}) {
  const { t, locale } = useLanguage(),
    [items, setItems] = useState<StudioPublication[]>([]),
    [invalid, setInvalid] = useState(false),
    [failed, setFailed] = useState<"initial" | "more" | null>(null),
    [denied, setDenied] = useState(false),
    [busy, setBusy] = useState(true),
    [cursor, setCursor] = useState<QueryDocumentSnapshot | null>(null),
    [more, setMore] = useState(false),
    [retry, setRetry] = useState(0);
  const generation = useRef(0);
  const queryIdentity = useRef(`${kind}:${locale}`);
  useEffect(() => {
    let alive = true;
    generation.current++;
    if (queryIdentity.current !== `${kind}:${locale}`) {
      queryIdentity.current = `${kind}:${locale}`;
      setFailed(null);
      setDenied(false);
    }
    setInvalid(false);
    setBusy(true);
    setItems([]);
    setCursor(null);
    setMore(false);
    void catalogRequest(
      getDocsFromServer(
        query(
          collection(db, "publicStudioContent"),
          where("kind", "==", kind),
          where("locale", "==", locale),
          orderBy("__name__"),
          limit(21),
        ),
      ),
    )
      .then((s) => {
        if (alive) {
          setFailed(null);
          setDenied(false);
          const page = s.docs.slice(0, 20);
          const parsed = parseStudioPublicationPage(
            page.map((d) => ({ id: d.id, data: d.data() })),
            kind,
            locale,
          );
          setItems(parsed.items);
          setInvalid(parsed.invalid);
          setCursor(page.at(-1) ?? null);
          setMore(s.size > 20);
        }
      })
      .catch((error: unknown) => {
        if (alive) {
          setFailed("initial");
          setDenied(catalogAccessDenied(error));
        }
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
      generation.current++;
    };
  }, [kind, locale, retry]);
  async function next() {
    if (!cursor || busy) return;
    const currentGeneration = generation.current;
    setBusy(true);
    try {
      const s = await catalogRequest(
        getDocsFromServer(
          query(
            collection(db, "publicStudioContent"),
            where("kind", "==", kind),
            where("locale", "==", locale),
            orderBy("__name__"),
            startAfter(cursor),
            limit(21),
          ),
        ),
      );
      if (currentGeneration !== generation.current) return;
      setFailed(null);
      setDenied(false);
      const page = s.docs.slice(0, 20);
      const parsed = parseStudioPublicationPage(
        page.map((d) => ({ id: d.id, data: d.data() })),
        kind,
        locale,
      );
      setItems((current) => [...current, ...parsed.items]);
      setInvalid((previous) => previous || parsed.invalid);
      setCursor(page.at(-1) ?? null);
      setMore(s.size > 20);
    } catch (error: unknown) {
      if (currentGeneration === generation.current) {
        setFailed("more");
        setDenied(catalogAccessDenied(error));
      }
    } finally {
      if (currentGeneration === generation.current) setBusy(false);
    }
  }
  if (!embedded && !items.length && !failed && !invalid && !more) return null;
  return (
    <section
      className={
        embedded
          ? "projects-library-card studio-public"
          : "narrow studio-public"
      }
    >
      {embedded ? (
        <h3>
          {t(
            kind === "project"
              ? text("Dự án", "Projects")
              : text("Bài thực hành", "Labs"),
          )}
        </h3>
      ) : (
        <h2>{t(text("Nội dung mới", "New content"))}</h2>
      )}
      {embedded && !busy && !failed && !invalid && !items.length && !more && (
        <p role="status">
          {t(
            kind === "project"
              ? text("Chưa có dự án được đăng.", "No projects published yet.")
              : text(
                  "Chưa có bài thực hành được đăng.",
                  "No labs published yet.",
                ),
          )}
        </p>
      )}
      {invalid && (
        <p role="status">
          {t(
            text(
              "Một số nội dung không hợp lệ nên chưa hiển thị.",
              "Some content is invalid and has been hidden.",
            ),
          )}
        </p>
      )}
      {failed && (
        <p role="status">
          {t(
            text(
              embedded
                ? denied
                  ? "Danh sách hiện chưa truy cập được."
                  : "Chưa tải được danh sách."
                : "Chưa tải được nội dung mới.",
              embedded
                ? denied
                  ? "This list is currently unavailable."
                  : "Could not load this list."
                : "New content could not be loaded.",
            ),
          )}{" "}
          <button
            disabled={busy}
            onClick={() =>
              failed === "more" ? void next() : setRetry((x) => x + 1)
            }
          >
            {t(busy ? text("Đang tải…", "Loading…") : text("Thử lại", "Retry"))}
          </button>
        </p>
      )}
      <LoadingRegion loading={busy && !failed} label={text("Đang tải danh sách…", "Loading list…")}>
        <div className="studio-catalog">
          {items.map((r) => (
            <Link className="studio-panel" key={r.id} to={contentPath(r.input)}>
              <strong>{r.input.title}</strong>
              <p>{r.input.outcome}</p>
              <small>{r.input.track}</small>
            </Link>
          ))}
        </div>
      </LoadingRegion>
      {more && failed !== "more" && (
        <button disabled={busy} onClick={() => void next()}>
          {t(text("Xem thêm", "Show more"))}
        </button>
      )}
    </section>
  );
}
