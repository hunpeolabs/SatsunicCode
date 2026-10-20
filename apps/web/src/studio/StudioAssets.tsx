import { LoadingState } from "../components/LoadingRegion";
import { useScopeLabels } from "./components/scope-labels";
import { useState, useRef, useEffect } from "react";
import type {
  ManagementGrant,
  StudioAsset,
} from "../../../../packages/domain/src/studio-management";
import {
  studioInput,
  type StudioInput,
} from "../../../../packages/domain/src/studio";
import { z } from "zod";
import { Field, useWords, PageHeading } from "./ui";
import {
  DataTable,
  Tabs,
  Stepper,
  useCommand,
  useResource,
  ResourceState,
  Pager,
  useCursor,
  commandId,
  confirmLeave,
  type Page,
} from "./components/Management";
export function AssetUpload({
  scope = "personal",
  scopeId = "self",
  onReady,
  disabled = false,
  onBusyChange,
  onDirtyChange,
}: {
  scope?: StudioAsset["scope"];
  scopeId?: string;
  onReady: (asset: StudioAsset) => void;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { w } = useWords(),
    [file, setFile] = useState<File>(),
    [rights, setRights] = useState(""),
    [error, setError] = useState(""),
    [reading, setReading] = useState(false),
    a = useCommand(),
    inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    onBusyChange?.(reading || a.busy);
  }, [reading, a.busy, onBusyChange]);
  useEffect(() => {
    onDirtyChange?.(!!file || rights !== "" || reading || a.busy);
  }, [file, rights, reading, a.busy, onDirtyChange]);
  async function submit() {
    if (!file || disabled || reading || a.busy) return;
    if (
      file.size > 2 * 1024 * 1024 ||
      !["text/plain", "image/png", "application/pdf"].includes(file.type)
    ) {
      setError(
        w(
          "Chọn tệp text, PNG hoặc PDF tối đa 2 MiB.",
          "Choose a text, PNG or PDF file up to 2 MiB.",
        ),
      );
      return;
    }
    setError("");
    setReading(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      await a.execute<StudioAsset>(
        "uploadStudioAsset",
        {
          requestId: commandId(),
          id: commandId(),
          scope,
          scopeId,
          name: file.name,
          mime: file.type,
          rights,
          base64: btoa(binary),
        },
        (asset) => {
          onReady(asset);
          setFile(undefined);
          setRights("");
          if (inputRef.current) inputRef.current.value = "";
        },
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit().catch(() =>
          setError(w("Chưa đọc được tệp.", "File could not be read.")),
        );
      }}
    >
      <fieldset disabled={disabled || reading || a.busy}>
        <Field label={w("Tệp · Tối đa 2 MiB", "File · Up to 2 MiB")}>
          <input
            ref={inputRef}
            required
            type="file"
            accept=".txt,.png,.pdf"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
        </Field>
        <Field label={w("Nguồn & quyền sử dụng", "Source & usage rights")}>
          <textarea
            required
            maxLength={1000}
            value={rights}
            onChange={(e) => setRights(e.target.value)}
          />
        </Field>
        <button>{w("Tải lên & kiểm tra", "Upload & verify")}</button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {reading && !a.busy && !error && (
        <LoadingState className="loading-state--compact" />
      )}
      {a.messages}
    </form>
  );
}
export default function StudioAssets({
  management,
}: {
  management: ManagementGrant;
}) {
  const scopeLabels = useScopeLabels();
  const { w } = useWords(),
    [tab, setTab] = useState(
      management.permissions.includes("assets") ? "assets" : "import",
    ),
    [scope, setScope] = useState<StudioAsset["scope"]>("track"),
    [scopeId, setScopeId] = useState(
      management.tracks.find((x) => x !== "*") ?? "dsa",
    ),
    cursor = useCursor(),
    r = useResource<Page<StudioAsset>>(
      "listStudioAssets",
      {
        scope,
        scopeId,
        ...(cursor.cursor ? { cursor: cursor.cursor } : {}),
      },
      "",
      tab === "assets" &&
        management.permissions.includes("assets") &&
        !!scopeId,
    );
  return (
    <>
      <PageHeading
        title={w("Tệp & nhập liệu", "Files & imports")}
        description={w(
          "Quản lý tệp và kiểm tra dữ liệu nhập.",
          "Manage files and check imports.",
        )}
      />
      <Tabs
        value={tab}
        onChange={(value) => {
          if (confirmLeave()) setTab(value);
        }}
        tabs={[
          ...(management.permissions.includes("assets")
            ? [["assets", w("Tệp", "Files")] as [string, string]]
            : []),
          ...(management.permissions.includes("import")
            ? [["import", w("Nhập dữ liệu", "Imports")] as [string, string]]
            : []),
        ]}
      />
      {tab === "import" ? (
        <ImportWorkspace />
      ) : (
        <>
          <section className="studio-panel">
            <Field label={w("Phạm vi", "Scope")}>
              <select
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value as typeof scope);
                  setScopeId(
                    e.target.value === "org"
                      ? (management.orgs[0] ?? "")
                      : (management.tracks.find((t) => t !== "*") ?? "dsa"),
                  );
                  cursor.reset();
                }}
              >
                <option value="track">{w("Hướng học", "Track")}</option>
                <option value="org">{w("Tổ chức", "Organization")}</option>
              </select>
            </Field>
            <Field label={w("Hướng học / tổ chức", "Track / organization")}>
              <select
                value={scopeId}
                onChange={(e) => {
                  setScopeId(e.target.value);
                  cursor.reset();
                }}
              >
                <option value="">{w("Chọn phạm vi", "Choose scope")}</option>
                {(scope === "org"
                  ? management.orgs
                  : management.tracks.includes("*")
                    ? scopeLabels.trackIds
                    : management.tracks
                ).map((id) => (
                  <option key={id} value={id}>
                    {scope === "org"
                      ? `${scopeLabels.org(id)} · ${id}`
                      : scopeLabels.track(id)}
                  </option>
                ))}
              </select>
            </Field>
            <AssetUpload scope={scope} scopeId={scopeId} onReady={r.reload} />
          </section>
          <ResourceState
            error={r.error}
            refreshing={r.refreshing}
            loading={!r.value}
            reload={r.reload}
          />
          {r.value && (
            <>
              <DataTable
                rows={r.value.items}
                columns={[
                  {
                    label: w("Tệp", "File"),
                    render: (x) => (
                      <>
                        <strong>{x.name}</strong>
                        <small>{x.mime}</small>
                      </>
                    ),
                  },
                  {
                    label: w("Kích thước", "Size"),
                    render: (x) => `${(x.size / 1024).toFixed(1)} KiB`,
                  },
                  {
                    label: w("Trạng thái", "Status"),
                    render: (x) =>
                      x.status === "ready"
                        ? w("Đã kiểm tra", "Verified")
                        : w("Đang kiểm tra", "Verification pending"),
                  },
                  {
                    label: w("Quyền sử dụng", "Usage rights"),
                    render: (x) => x.rights,
                  },
                ]}
              />
              <Pager
                cursor={r.value.cursor}
                canBack={cursor.canBack}
                onBack={cursor.back}
                onNext={() => cursor.next(r.value!.cursor)}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
interface Job {
  id: string;
  inputHash: string;
  expiresAtMs: number;
  source: string;
  revision: number;
  rows: {
    id: string;
    input: StudioInput;
    error: string | null;
    status: string;
  }[];
}
function ImportWorkspace() {
  const { w } = useWords(),
    [step, setStep] = useState(0),
    [source, setSource] = useState(""),
    [rows, setRows] = useState<{ id: string; input: StudioInput }[]>(),
    [job, setJob] = useState<Job>(),
    [error, setError] = useState(""),
    [reading, setReading] = useState(false),
    a = useCommand(),
    historyPages = useCursor(),
    history = useResource<
      Page<{ id: string; source: string; total: number; succeeded: number }>
    >("listStudioImports", {
      ...(historyPages.cursor ? { cursor: historyPages.cursor } : {}),
    });
  const fileGeneration = useRef(0);
  async function file(file: File | undefined) {
    const generation = ++fileGeneration.current;
    setError("");
    setRows(undefined);
    setJob(undefined);
    if (!file) return;
    if (file.size > 200 * 1024) {
      setError(w("Tệp tối đa 200 KiB.", "File limit is 200 KiB."));
      return;
    }
    setReading(true);
    try {
      const schema = z
          .array(
            z
              .object({
                id: z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),
                input: studioInput,
              })
              .strict(),
          )
          .min(1)
          .max(50),
        parsed = schema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) throw Error();
      if (generation === fileGeneration.current) setRows(parsed.data);
    } catch {
      if (generation === fileGeneration.current)
        setError(
          w(
            "Tệp JSON cần 1–50 mục gồm mã và nội dung đúng mẫu.",
            "JSON must contain 1–50 items with an ID and valid content.",
          ),
        );
    } finally {
      if (generation === fileGeneration.current) setReading(false);
    }
  }
  return (
    <section data-studio-dirty>
      <Stepper
        step={step}
        disabled={a.busy || reading}
        onChange={setStep}
        labels={[
          w("Chọn tệp", "Choose file"),
          w("Kiểm tra", "Validate"),
          w("Nhập nháp", "Import drafts"),
        ]}
      />
      {step === 0 && (
        <section className="studio-panel">
          <Field label={w("Nguồn & quyền sử dụng", "Source & usage rights")}>
            <textarea
              maxLength={1000}
              minLength={5}
              disabled={a.busy || reading}
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setJob(undefined);
              }}
            />
          </Field>
          <Field
            label={w(
              "Tệp JSON · Tối đa 50 mục / 200 KiB",
              "JSON file · Up to 50 items / 200 KiB",
            )}
          >
            <input
              type="file"
              disabled={a.busy || reading}
              accept=".json,application/json"
              onChange={(e) => void file(e.target.files?.[0])}
            />
          </Field>
          <p>
            {w(
              "Chỉ nhập vào nháp. Không nhập quyền, điểm hoặc dữ liệu thu nhập.",
              "Imports create drafts only. Access, scores and compensation data cannot be imported.",
            )}
          </p>
          <a href="/studio-import-example.json" download>
            {w("Tải mẫu JSON", "Download JSON template")}
          </a>
          <button
            disabled={a.busy || reading || !rows || source.trim().length < 5}
            onClick={() =>
              void a.execute<{ job: Job }>(
                "dryRunStudioImport",
                { requestId: commandId(), rows, source },
                (v) => {
                  setJob(v.job);
                  setStep(1);
                  history.reload();
                },
              )
            }
          >
            {w("Kiểm tra tệp", "Validate file")}
          </button>
        </section>
      )}
      {job && step > 0 && (
        <>
          <DataTable
            rows={job.rows}
            columns={[
              {
                label: w("Tên", "Title"),
                render: (x) => x.input.title || w("Chưa đặt tên", "Untitled"),
              },
              {
                label: w("Kết quả", "Result"),
                render: (x) =>
                  x.status === "succeeded"
                    ? w("Đã nhập", "Imported")
                    : x.status === "ready"
                      ? w("Hợp lệ", "Valid")
                      : x.status === "unknown"
                        ? w("Chưa xác nhận", "Unconfirmed")
                        : x.error === "duplicate"
                          ? w("Mã đã tồn tại", "ID already exists")
                          : x.error === "dependency"
                            ? w(
                                "Liên kết chưa xuất bản",
                                "Linked content is unpublished",
                              )
                            : w("Chưa nhập được", "Import failed"),
              },
            ]}
          />
          <p>
            {w(
              "Các mục lỗi sẽ được bỏ qua. Mục hợp lệ được lưu thành nháp.",
              "Invalid rows are skipped. Valid rows are saved as drafts.",
            )}
          </p>
          <p>
            {w("Kết quả kiểm tra có hiệu lực đến", "Validation expires at")}{" "}
            {new Date(job.expiresAtMs).toLocaleString()}
          </p>
          <button
            disabled={a.busy}
            onClick={() =>
              void a.execute<{ job: Job }>(
                "revalidateStudioImport",
                {
                  id: job.id,
                  requestId: commandId(),
                  expectedRevision: job.revision,
                },
                (v) => {
                  setJob(v.job);
                  history.reload();
                },
              )
            }
          >
            {w("Kiểm tra lại các mục còn lại", "Revalidate remaining rows")}
          </button>
          <button
            disabled={
              a.busy ||
              job.expiresAtMs <= Date.now() ||
              !job.rows.some((x) => ["ready", "unknown"].includes(x.status))
            }
            onClick={() =>
              void a.execute(
                "applyStudioImportBatch",
                { id: job.id, inputHash: job.inputHash },
                async () => {
                  const { call } = await import("./api");
                  try {
                    const v = await call<{ job: Job }>("getStudioImport", {
                      id: job.id,
                    });
                    setJob(v.job);
                    setStep(2);
                    history.reload();
                  } catch {
                    setError(
                      w(
                        "Chưa tải được kết quả. Mở lại từ lịch sử.",
                        "Results could not be loaded. Reopen from history.",
                      ),
                    );
                  }
                },
              )
            }
          >
            {step === 1
              ? w("Nhập các mục hợp lệ", "Import valid rows")
              : w("Tiếp tục / kiểm tra lại", "Continue / check again")}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {a.messages}
      <h2>{w("Lịch sử nhập", "Import history")}</h2>
      <ResourceState
        error={history.error}
        refreshing={history.refreshing}
        loading={!history.value}
        reload={history.reload}
      />
      {history.value && (
        <DataTable
          rows={history.value.items}
          columns={[
            { label: w("Nguồn", "Source"), render: (x) => x.source },
            {
              label: w("Đã nhập", "Imported"),
              render: (x) => `${x.succeeded}/${x.total}`,
            },
            {
              label: w("Thao tác", "Action"),
              render: (x) => (
                <button
                  disabled={a.busy}
                  onClick={() =>
                    void a.execute<{ job: Job }>(
                      "getStudioImport",
                      { id: x.id },
                      (v) => {
                        setJob(v.job);
                        setStep(2);
                      },
                    )
                  }
                >
                  {w("Mở", "Open")}
                </button>
              ),
            },
          ]}
        />
      )}
      <Pager
        cursor={history.value?.cursor ?? null}
        canBack={historyPages.canBack}
        onBack={historyPages.back}
        onNext={() => historyPages.next(history.value?.cursor ?? null)}
      />
    </section>
  );
}
