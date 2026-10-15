import { LoadingState } from "../../components/LoadingRegion";
import { useEffect, useState, type ReactNode } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../../firebase";
import { text, useLanguage } from "../../i18n";
import {
  dsaPublishedReaderInputSchema,
  type DsaPublishedReaderInput,
  type DsaPublishedReaderResult,
} from "../../../../../packages/contracts/src/dsa-published-reader";
import PublishedDsaWorkspace from "./PublishedDsaWorkspace";
import { verifiedPublishedDsa } from "./dsa-published-model";

export type PublishedDsaLoader = (
  request: DsaPublishedReaderInput,
) => Promise<unknown>;
export const loadPublishedDsa: PublishedDsaLoader = async (input) =>
  (await httpsCallable(functions, "getPublishedDsaV1")(input)).data;
export default function PublishedDsaReader({
  slug,
  revision,
  versionKey,
  absent,
  load = loadPublishedDsa,
}: {
  slug: string;
  revision?: string;
  versionKey?: string;
  absent?: ReactNode;
  load?: PublishedDsaLoader;
}) {
  const { t } = useLanguage(),
    key = JSON.stringify([slug, revision, versionKey]);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    value: DsaPublishedReaderResult;
  }>();
  useEffect(() => {
    let live = true;
    const unavailable = () => {
      if (live)
        setLoaded({
          key,
          value: {
            schemaVersion: "dsa-published-reader-v1",
            state: "UNAVAILABLE",
          },
        });
    };
    const parsed = dsaPublishedReaderInputSchema.safeParse({
      slug,
      ...(revision === undefined ? {} : { revision }),
    });
    if (!parsed.success) {
      setLoaded({
        key,
        value: { schemaVersion: "dsa-published-reader-v1", state: "INVALID" },
      });
      return;
    }
    const timer = setTimeout(() => {
      unavailable();
      live = false;
    }, 15000);
    void load(parsed.data)
      .then((raw) => verifiedPublishedDsa(raw, parsed.data, versionKey))
      .then((value) => {
        if (live) setLoaded({ key, value });
      })
      .catch(unavailable)
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, load, retry]);
  const value = loaded?.key === key ? loaded.value : undefined;
  if (!value)
    return (
      <LoadingState variant="page" label={t(text("Đang tải bài đã xuất bản…", "Loading the published problem…"))} />
    );
  if (value.state === "ABSENT" && absent) return <>{absent}</>;
  if (value.state === "PUBLISHED")
    return (
      <PublishedDsaWorkspace
        key={JSON.stringify(value.pair.binding)}
        publication={value}
      />
    );
  return (
    <section className="narrow" role="alert">
      <p>
        {t(
          value.state === "UNAVAILABLE"
            ? text(
                "Chưa tải hoặc xác minh được bài đã xuất bản.",
                "The published problem could not be loaded or verified.",
              )
            : text(
                "Không tìm thấy phiên bản đã xuất bản hợp lệ.",
                "A valid published version was not found.",
              ),
        )}
      </p>
      {value.state === "UNAVAILABLE" && (
        <button
          type="button"
          onClick={() => {
            setLoaded(undefined);
            setRetry((v) => v + 1);
          }}
        >
          {t(text("Tải lại bài", "Reload problem"))}
        </button>
      )}
    </section>
  );
}
