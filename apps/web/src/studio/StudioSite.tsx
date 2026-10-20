import { useEffect, useState } from "react";
import {
  defaultSiteConfig,
  type SiteConfig,
  type SiteConfigRecord,
} from "../../../../packages/domain/src/studio-site";
import type { ManagementGrant } from "../../../../packages/domain/src/studio-management";
import { Field, useWords, PageHeading } from "./ui";
import {
  useResource,
  useCommand,
  ResourceState,
  Stepper,
  Tabs,
  commandId,
} from "./components/Management";
import { SiteConfigPreview } from "./PublicSiteConfig";
import VersionHistory from "./components/VersionHistory";
import PublishedPicker from "./components/PublishedPicker";
export default function StudioSite({
  management,
  onDirty,
}: {
  management: ManagementGrant;
  onDirty: (v: boolean) => void;
}) {
  const { w } = useWords(),
    r = useResource<{
      record: SiteConfigRecord | null;
      versions: { revision: number }[];
    }>("getStudioSiteConfig", {}),
    a = useCommand(),
    [input, setInput] = useState<SiteConfig>(),
    [step, setStep] = useState(0),
    [tab, setTab] = useState("tracks"),
    [reason, setReason] = useState("");
  useEffect(() => {
    if (r.value) setInput(r.value.record?.input ?? defaultSiteConfig);
  }, [r.value]);
  const dirty =
    !!input &&
    JSON.stringify(input) !==
      JSON.stringify(r.value?.record?.input ?? defaultSiteConfig);
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);
  if (!input || !r.value)
    return (
      <>
        <PageHeading
          title={w("Trang chủ", "Homepage")}
          description={w(
            "Biên tập nội dung hiển thị trên trang chủ.",
            "Edit homepage content.",
          )}
        />
        <ResourceState
          error={r.error}
          refreshing={r.refreshing}
          loading={!r.value}
          reload={r.reload}
        />
      </>
    );
  const record = r.value.record,
    update = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) =>
      setInput({ ...input, [key]: value }),
    execute = (action: string, extra: Record<string, unknown> = {}) =>
      void a.execute(
        "changeStudioSiteConfig",
        {
          requestId: commandId(),
          expectedRevision: record?.revision ?? 0,
          action,
          ...extra,
        },
        () => {
          if (action === "publish")
            window.dispatchEvent(new Event("studio:site-published"));
          onDirty(false);
          r.reload();
        },
      );
  return (
    <>
      <PageHeading
        title={w("Trang chủ", "Homepage")}
        description={w(
          "Biên tập nội dung hiển thị trên trang chủ.",
          "Edit homepage content.",
        )}
      />
      <ResourceState
        error={r.error}
        refreshing={r.refreshing}
        loading={false}
        reload={r.reload}
      />
      <Stepper
        step={step}
        onChange={setStep}
        labels={[
          w("Nội dung", "Content"),
          w("Xem trước", "Preview"),
          w("Duyệt bài", "Review"),
        ]}
      />
      {step === 0 && (
        <fieldset
          className="studio-site-fields"
          disabled={a.busy || !management.permissions.includes("site-edit")}
        >
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              ["tracks", w("Hướng học", "Paths")],
              ["featured", w("Nổi bật", "Featured")],
              ["navigation", w("Điều hướng", "Navigation")],
            ]}
          />
          {tab === "tracks" && (
            <>
              {input.tracks.map((t, i) => (
                <fieldset key={i}>
                  <Field label={w("Tên tiếng Việt", "Vietnamese label")}>
                    <input
                      value={t.label.vi}
                      onChange={(e) =>
                        update(
                          "tracks",
                          input.tracks.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, vi: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={w("Tên tiếng Anh", "English label")}>
                    <input
                      value={t.label.en}
                      onChange={(e) =>
                        update(
                          "tracks",
                          input.tracks.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, en: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <p>{t.path}</p>
                  <div className="studio-actions">
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "tracks",
                          input.tracks.filter((_, j) => i !== j),
                        )
                      }
                    >
                      {w("Bỏ hướng học", "Remove path")}
                    </button>
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => {
                        const next = [...input.tracks];
                        [next[i - 1], next[i]] = [next[i]!, next[i - 1]!];
                        update("tracks", next);
                      }}
                    >
                      {w("Đưa lên", "Move up")}
                    </button>
                  </div>
                </fieldset>
              ))}
              <PublishedPicker
                onSelect={(p) => {
                  if (!input.tracks.some((t) => t.id === p.input.track))
                    update("tracks", [
                      ...input.tracks,
                      {
                        id: p.input.track,
                        label: { vi: p.input.title, en: p.input.title },
                        path: `/${p.input.kind === "roadmap" ? "roadmaps" : p.input.kind === "challenge" ? "practice" : "projects"}/${p.input.slug}`,
                        versionKey: `${p.id}--${p.revision}`,
                      },
                    ]);
                }}
                kinds={["roadmap", "project", "lab", "challenge"]}
              />
            </>
          )}
          {tab === "featured" && (
            <>
              {input.featured.map((f, i) => (
                <fieldset key={i}>
                  <Field label={w("Tên tiếng Việt", "Vietnamese label")}>
                    <input
                      value={f.label.vi}
                      onChange={(e) =>
                        update(
                          "featured",
                          input.featured.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, vi: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={w("Tên tiếng Anh", "English label")}>
                    <input
                      value={f.label.en}
                      onChange={(e) =>
                        update(
                          "featured",
                          input.featured.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, en: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <div className="studio-actions">
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "featured",
                          input.featured.filter((_, j) => i !== j),
                        )
                      }
                    >
                      {w("Bỏ", "Remove")}
                    </button>
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => {
                        const next = [...input.featured];
                        [next[i - 1], next[i]] = [next[i]!, next[i - 1]!];
                        update("featured", next);
                      }}
                    >
                      {w("Đưa lên", "Move up")}
                    </button>
                  </div>
                </fieldset>
              ))}
              <PublishedPicker
                onSelect={(p) =>
                  update("featured", [
                    ...input.featured,
                    {
                      label: { vi: p.input.title, en: p.input.title },
                      versionKey: `${p.id}--${p.revision}`,
                    },
                  ])
                }
              />
            </>
          )}
          {tab === "navigation" && (
            <>
              {input.navigation.map((n, i) => (
                <fieldset key={n.path}>
                  <Field label={w("Tên tiếng Việt", "Vietnamese label")}>
                    <input
                      value={n.label.vi}
                      onChange={(e) =>
                        update(
                          "navigation",
                          input.navigation.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, vi: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={w("Tên tiếng Anh", "English label")}>
                    <input
                      value={n.label.en}
                      onChange={(e) =>
                        update(
                          "navigation",
                          input.navigation.map((x, j) =>
                            i === j
                              ? {
                                  ...x,
                                  label: { ...x.label, en: e.target.value },
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        "navigation",
                        input.navigation.filter((_, j) => i !== j),
                      )
                    }
                  >
                    {w("Bỏ", "Remove")}
                  </button>
                </fieldset>
              ))}
              <Field label={w("Thêm mục điều hướng", "Add destination")}>
                <select
                  value=""
                  onChange={(e) => {
                    if (
                      e.target.value &&
                      !input.navigation.some((n) => n.path === e.target.value)
                    )
                      update("navigation", [
                        ...input.navigation,
                        {
                          path: e.target
                            .value as SiteConfig["navigation"][number]["path"],
                          label: {
                            vi: e.target.selectedOptions[0]!.text,
                            en: e.target.selectedOptions[0]!.text,
                          },
                        },
                      ]);
                  }}
                >
                  <option value="">{w("Chọn trang", "Choose page")}</option>
                  {[
                    "/roadmaps",
                    "/practice",
                    "/projects",
                    "/interview-board",
                    "/companies",
                    "/salaries",
                    "/progress",
                  ].map((path, i) => (
                    <option value={path} key={path}>
                      {
                        [
                          w("Lộ trình", "Roadmaps"),
                          w("Luyện tập", "Practice"),
                          w("Dự án", "Projects"),
                          w("Phỏng vấn", "Interviews"),
                          w("Công ty", "Companies"),
                          w("Thu nhập", "Compensation"),
                          w("Tiến độ", "Progress"),
                        ][i]
                      }
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </fieldset>
      )}
      {step === 1 && <SiteConfigPreview input={input} />}
      <div className="studio-actions">
        {management.permissions.includes("site-edit") && (
          <button disabled={a.busy} onClick={() => execute("save", { input })}>
            {w("Lưu nháp", "Save draft")}
          </button>
        )}
        {step === 2 && record && (
          <>
            {record.status === "draft" &&
              management.permissions.includes("site-edit") && (
                <button
                  disabled={dirty || a.busy}
                  onClick={() => execute("submit")}
                >
                  {w("Gửi duyệt", "Request review")}
                </button>
              )}
            {record.status === "review" &&
              management.permissions.includes("site-review") && (
                <>
                  <button
                    disabled={dirty || a.busy}
                    onClick={() => execute("approve")}
                  >
                    {w("Duyệt", "Approve")}
                  </button>
                  <Field label={w("Lý do cần sửa", "Reason for changes")}>
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
                  <button
                    disabled={a.busy || !reason}
                    onClick={() => execute("return", { reason })}
                  >
                    {w("Yêu cầu sửa", "Request changes")}
                  </button>
                </>
              )}
            {record.status === "approved" &&
              management.permissions.includes("site-publish") && (
                <button
                  disabled={
                    a.busy || dirty || record.liveRevision === record.revision
                  }
                  onClick={() => execute("publish")}
                >
                  {w("Xuất bản", "Publish")}
                </button>
              )}
            <VersionHistory
              key={record?.revision}
              name="getStudioSiteConfig"
              data={{}}
              disabled={
                a.busy || dirty || !management.permissions.includes("site-edit")
              }
              onRestore={(revision) =>
                execute("restore", { restoreRevision: revision })
              }
            />
          </>
        )}
      </div>
      {a.messages}
    </>
  );
}
