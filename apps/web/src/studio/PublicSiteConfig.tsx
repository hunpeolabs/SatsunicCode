import { useEffect, useState } from "react";
import { getDoc, doc } from "firebase/firestore/lite";
import { NavigationLink as Link } from "../components/NavigationLink";
import {
  siteConfig,
  type SiteConfig,
} from "../../../../packages/domain/src/studio-site";
import { litePublicDb } from "../firebase";
import { useWords } from "./ui";
export function usePublicSiteConfig(enabled = true, revision = 0) {
  const [value, setValue] = useState<SiteConfig | null>(null);
  useEffect(() => {
    let alive = true;
    if (!enabled) return;
    void getDoc(doc(litePublicDb, "publicSiteConfig", "current"))
      .then((s) => {
        const p = siteConfig.safeParse(s.data()?.input);
        if (alive) setValue(p.success ? p.data : null);
      })
      .catch(() => {
        if (alive) setValue(null);
      });
    return () => {
      alive = false;
    };
  }, [enabled, revision]);
  return value;
}
/** Same ordered, version-pinned cards in author preview and public homepage. */
export function SiteConfigPreview({ input }: { input: SiteConfig }) {
  const { w, en } = useWords();
  return (
    <section className="studio-site-preview">
      <h2>{w("Hướng học", "Learning paths")}</h2>
      <div className="studio-catalog">
        {input.tracks.map((t) => (
          <Link
            className="studio-panel"
            key={t.id}
            to={t.versionKey ? `/published/${t.versionKey}` : t.path}
          >
            <strong>{t.label[en ? "en" : "vi"]}</strong>
          </Link>
        ))}
      </div>
      {input.featured.length > 0 && (
        <>
          <h2>{w("Nội dung nổi bật", "Featured content")}</h2>
          <div className="studio-catalog">
            {input.featured.map((f) => (
              <Link
                key={f.versionKey}
                className="studio-panel"
                to={`/published/${f.versionKey}`}
              >
                {f.label[en ? "en" : "vi"]}
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
