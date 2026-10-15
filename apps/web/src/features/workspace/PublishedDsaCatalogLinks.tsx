import { LoadingRegion } from "../../components/LoadingRegion";
import { useEffect, useRef, useState } from "react";
import { collection, getDocs, limit, orderBy, query, startAfter, where } from "firebase/firestore/lite";
import { litePublicDb } from "../../firebase";
import { useLanguage, text } from "../../i18n";
import { NavigationLink } from "../../components/NavigationLink";
import { publishedDsaCatalogPage, type PublishedDsaCatalogItem } from "./dsa-published-catalog";
import { catalogRequest } from "../../studio/catalog-request";
import "../../studio/studio.css";

type Page = { locale: "en" | "vi"; items: PublishedDsaCatalogItem[]; cursor?: string; more: boolean; invalid: boolean; busy: boolean; failed: boolean };
/** Bounded public discovery only. The published reader independently verifies the pair/artifact. */
export default function PublishedDsaCatalogLinks() {
  const { locale, t } = useLanguage();
  const [page, setPage] = useState<Page>();
  const [retry, setRetry] = useState(0);
  const generation = useRef(0), inFlight = useRef(false);
  const current = page?.locale === locale ? page : undefined;
  useEffect(() => {
    const at = ++generation.current;
    inFlight.current = false;
    void load(at, locale);
    return () => { generation.current++; };
  }, [locale, retry]);
  async function load(at: number, language: "en" | "vi", previous?: Page) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPage(previous ? { ...previous, busy: true, failed: false } : { locale: language, items: [], more: false, invalid: false, busy: true, failed: false });
    try {
      const constraints = [where("kind", "==", "challenge"), where("locale", "==", language), orderBy("__name__"), ...(previous?.cursor ? [startAfter(previous.cursor)] : []), limit(21)];
      const result = await catalogRequest(getDocs(query(collection(litePublicDb, "publicStudioContent"), ...constraints)));
      if (generation.current !== at) return;
      const window = result.docs.slice(0,20);
      const parsed = publishedDsaCatalogPage(window.map(doc => ({ id: doc.id, data: doc.data() })), language);
      const unique = new Map((previous?.items ?? []).map(item => [item.key, item]));
      for (const item of parsed.items) unique.set(item.key, item);
      setPage({ locale: language, items: [...unique.values()], cursor: window.at(-1)?.id, more: result.size > 20, invalid: !!previous?.invalid || parsed.invalid, busy: false, failed: false });
    } catch {
      if (generation.current === at) setPage(previous ? { ...previous, busy: false, failed: true } : { locale: language, items: [], more: false, invalid: false, busy: false, failed: true });
    } finally {
      if (generation.current === at) inFlight.current = false;
    }
  }
  return <section className="studio-public" aria-label={t(text("Bài DSA đã xuất bản", "Published DSA problems"))}>
    <h2>{t(text("Bài DSA đã xuất bản", "Published DSA problems"))}</h2>
    {current?.failed && <p role="status">{t(text("Chưa tải được danh sách bài.", "Published problems could not be loaded."))} <button type="button" disabled={current.busy} onClick={() => current.cursor ? void load(generation.current,locale,current) : setRetry(value=>value+1)}>{t(text("Thử lại", "Retry"))}</button></p>}
    {current?.invalid && <p role="status">{t(text("Một số bài chưa xác minh được nên chưa hiển thị.", "Some problems could not be verified and are hidden."))}</p>}
    {current && !current.busy && !current.failed && !current.invalid && !current.items.length && <p role="status">{t(current.more ? text("Trang này chưa có bài DSA đã xuất bản.", "This page has no published DSA problems.") : text("Chưa có bài DSA được xuất bản.", "No DSA problems have been published yet."))}</p>}
    <LoadingRegion loading={(!current || current.busy) && !current?.failed} label={text("Đang tải danh sách bài…", "Loading published problems…")}><div className="studio-catalog">{current?.items.map(item => <NavigationLink className="studio-panel" key={item.key} to={item.href}><strong>{item.title}</strong><p>{item.outcome}</p></NavigationLink>)}</div></LoadingRegion>
    {current?.more && !current.failed && <button type="button" disabled={current.busy} onClick={()=>void load(generation.current,locale,current)}>{t(text("Xem thêm bài", "More problems"))}</button>}
  </section>;
}
