import { LoadingState } from "../components/LoadingRegion";
import { commandOutcomeUncertain } from "./components/command-state";
import ProjectFields from "./components/ProjectFields";
import { useEffect, useState, useRef } from "react";
import { useLanguage } from "../i18n";
import { Field, kinds, statuses, useWords } from "./ui";
import { Link } from "react-router-dom";
import {
  studioInput,
  dependencyIds,
  STUDIO_DEPENDENCY_LIMIT,
  STUDIO_NODE_LINK_LIMIT,
  validatePublication,
  type StudioGrant,
  type StudioInput,
} from "../../../../packages/domain/src/studio";
import {
  studioApi,
  studioError,
  type StudioChange,
  type StudioDetail,
  type StudioList,
} from "./api";
import ContentView, { contentPath } from "./ContentView";
export default function StudioEditor({
  id,
  access,
  uid,
  onDirty,
  onBack,
}: {
  id: string;
  access: StudioGrant;
  uid: string;
  onDirty: (dirty: boolean) => void;
  onBack: () => void;
}) {
  const { w, en } = useWords(),
    { t } = useLanguage();
  const [detail, setDetail] = useState<StudioDetail>(),
    [input, setInput] = useState<StudioInput>(),
    [confirmedSave, setConfirmedSave] = useState<StudioInput>(),
    [latest, setLatest] = useState<StudioDetail>();
  const [step, setStep] = useState(0),
    [tab, setTab] = useState("examples"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [issues, setIssues] = useState<
      { field: keyof StudioInput; message: string }[]
    >([]),
    [reason, setReason] = useState("");
  const [focusField, setFocusField] = useState<keyof StudioInput>();
  useEffect(() => {
    if (!focusField) return;
    const field =
      document.querySelector<HTMLElement>(
        `.studio-editor [name="${focusField}"]`,
      ) ?? document.querySelector<HTMLElement>(".studio-editor h2");
    field?.focus();
    setFocusField(undefined);
  }, [focusField, step]);
  const [load, setLoad] = useState(0),
    [uncertain, setUncertain] = useState(false),
    [refreshNeeded, setRefreshNeeded] = useState(false);
  const pending = useRef<StudioChange | null>(null);
  const commandInFlight = useRef(false);
  const dirty =
    !!input &&
    !!detail &&
    JSON.stringify(input) !==
      JSON.stringify(confirmedSave ?? detail.record.input);
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);
  useEffect(() => {
    let alive = true;
    setError("");
    setBusy(true);
    void studioApi
      .detail(id)
      .then((d) => {
        if (alive) {
          setDetail(d);
          setConfirmedSave(undefined);
          setInput(d.record.input);
          setLatest(undefined);
          setRefreshNeeded(false);
        }
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [id, load]);
  async function execute(command: StudioChange) {
    if (commandInFlight.current || busy || refreshNeeded) return;
    commandInFlight.current = true;
    pending.current = command;
    setBusy(true);
    setError("");
    setNotice("");
    setUncertain(false);
    try {
      await studioApi.change(command);
      pending.current = null;
      if (command.action === "save" && command.input) {
        const saved = studioInput.safeParse(command.input);
        if (saved.success) {
          setConfirmedSave(saved.data);
          setInput(saved.data);
        }
      }
      setNotice(
        command.action === "save"
          ? w("Đã lưu nháp.", "Draft saved.")
          : command.action === "submit"
            ? w("Đã gửi duyệt.", "Review requested.")
            : command.action === "approve"
              ? w("Đã duyệt nội dung.", "Content approved.")
              : command.action === "return"
                ? w("Đã yêu cầu chỉnh sửa.", "Changes requested.")
                : command.action === "restore"
                  ? w("Đã tạo bản nháp phục hồi.", "Restore draft created.")
                  : w("Đã xuất bản.", "Published."),
      );
      try {
        const d = await studioApi.detail(id);
        setDetail(d);
        setConfirmedSave(undefined);
        setLatest(undefined);
        if (command.action === "save" || command.action === "restore")
          setInput(d.record.input);
      } catch {
        setRefreshNeeded(true);
        setError(
          w(
            "Thay đổi đã được lưu nhưng chưa tải lại được. Xem bản mới để tiếp tục.",
            "Changes were saved, but the view could not refresh. Compare latest to continue.",
          ),
        );
      }
    } catch (e) {
      setError(studioError(e, en));
      const retryable = commandOutcomeUncertain(e, uncertain);
      if (retryable) setUncertain(true);
      else pending.current = null;
    } finally {
      commandInFlight.current = false;
      setBusy(false);
    }
  }
  function command(
    action: StudioChange["action"],
    extra: Partial<StudioChange> = {},
  ) {
    if (!detail || uncertain || refreshNeeded) return;
    void execute({
      requestId: crypto.randomUUID(),
      id,
      expectedRevision: detail.record.revision,
      action,
      ...extra,
    });
  }
  function update<K extends keyof StudioInput>(key: K, value: StudioInput[K]) {
    setInput((current) => (current ? { ...current, [key]: value } : current));
    setNotice("");
    setIssues((current) => current.filter((i) => i.field !== key));
  }
  function check(final: boolean) {
    if (!input) return false;
    const parsed = studioInput.safeParse(input);
    const errors = parsed.success
      ? []
      : parsed.error.issues.map((i) => ({
          field: i.path[0] as keyof StudioInput,
          message: w(
            "Trường này chưa đúng định dạng hoặc vượt giới hạn.",
            "Check this field's format or length.",
          ),
        }));
    if (final)
      errors.push(
        ...validatePublication(input).map((i) => ({
          field: i.field,
          message: en ? i.en : i.message,
        })),
      );
    if (dependencyIds(input).length > STUDIO_DEPENDENCY_LIMIT)
      errors.push({
        field: "relatedIds",
        message: w(
          "Giữ tối đa 20 nội dung liên kết trong mỗi bài hoặc roadmap.",
          "Keep at most 20 unique linked contents per item or roadmap.",
        ),
      });
    setIssues(errors);
    return !errors.length;
  }
  async function compareLatest() {
    setBusy(true);
    setError("");
    try {
      setLatest(await studioApi.detail(id));
    } catch (e) {
      setError(studioError(e, en));
    } finally {
      setBusy(false);
    }
  }
  if (!detail || !input)
    return (
      <section className="studio-panel">
        <h1>{w("Mở nội dung", "Open content")}</h1>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <LoadingState label={w("Đang tải…", "Loading…")} />
        )}
        <button disabled={busy} onClick={() => setLoad((x) => x + 1)}>
          {w("Tải lại", "Reload")}
        </button>
        <button onClick={onBack}>{w("Về danh sách", "Back to content")}</button>
      </section>
    );
  const r = detail.record,
    editable =
      access.roles.includes("editor") && r.createdBy === uid && !uncertain;
  const reviewer = access.roles.includes("reviewer") && r.createdBy !== uid,
    publisher = access.roles.includes("publisher") && r.createdBy !== uid;
  const labels = [
    w("Thông tin", "Details"),
    w("Nội dung", "Content"),
    w("Cấu trúc", "Structure"),
    w("Xem trước", "Preview"),
    editable ? w("Gửi duyệt", "Review") : w("Duyệt", "Review"),
  ];
  const fieldStep = (field: keyof StudioInput) =>
    ["title", "slug", "track", "locale", "outcome", "rights"].includes(field)
      ? 0
      : field === "body"
        ? 1
        : 2;
  const textField = (
    key:
      | "title"
      | "slug"
      | "track"
      | "outcome"
      | "body"
      | "rights"
      | "constraints",
    label: string,
    multiline = false,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      {multiline ? (
        <textarea
          name={key}
          rows={key === "body" ? 15 : 4}
          value={input[key]}
          aria-invalid={issues.some((i) => i.field === key) || undefined}
          aria-describedby={
            issues.some((i) => i.field === key)
              ? `studio-error-${key}`
              : undefined
          }
          onChange={(e) => update(key, e.target.value)}
        />
      ) : (
        <input
          name={key}
          maxLength={
            key === "title"
              ? 160
              : key === "slug" || key === "track"
                ? 80
                : 2000
          }
          value={input[key]}
          disabled={(key === "slug" || key === "track") && !!r.liveRevision}
          aria-invalid={issues.some((i) => i.field === key) || undefined}
          aria-describedby={
            issues.some((i) => i.field === key)
              ? `studio-error-${key}`
              : undefined
          }
          onChange={(e) => update(key, e.target.value)}
        />
      )}
      {issues.some((i) => i.field === key) && (
        <small id={`studio-error-${key}`} className="studio-field-error">
          {issues
            .filter((i) => i.field === key)
            .map((i) => i.message)
            .join(" ")}
        </small>
      )}
    </Field>
  );
  return (
    <>
      <div className="studio-heading studio-editor-heading">
        <div>
          <button className="studio-back" onClick={onBack}>
            ← {w("Nội dung", "Content")}
          </button>
          <h1>{input.title || w("Nội dung mới", "New content")}</h1>
          <p>
            {t(kinds[input.kind])} ·{" "}
            <span className={`studio-badge ${r.status}`}>
              {t(statuses[r.status])}
            </span>{" "}
            · {w("Phiên bản", "Revision")} {r.revision}
          </p>
        </div>
        <div className="studio-actions studio-editor-actions">
          <button type="button" onClick={() => setStep(3)}>
            {w("Xem trước", "Preview")}
          </button>
          <span className="studio-muted" role="status">
            {dirty
              ? w("Chưa lưu thay đổi", "Unsaved changes")
              : w("Đã lưu", "Saved")}
          </span>
          {editable && (
            <button
              className="primary"
              disabled={busy || uncertain || refreshNeeded || !dirty}
              onClick={() => {
                if (check(false)) command("save", { input });
              }}
            >
              {busy ? w("Đang lưu…", "Saving…") : w("Lưu nháp", "Save draft")}
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="studio-alert" role="alert">
          <p>{error}</p>
          {uncertain && pending.current ? (
            <button
              disabled={busy}
              onClick={() => {
                if (pending.current) void execute(pending.current);
              }}
            >
              {w("Kiểm tra lại yêu cầu", "Check request again")}
            </button>
          ) : (
            <button disabled={busy} onClick={() => void compareLatest()}>
              {w("Xem bản mới", "Compare latest")}
            </button>
          )}
        </div>
      )}
      {notice && (
        <p role="status" className="studio-success">
          {notice}
        </p>
      )}
      {r.reason && (
        <p className="studio-alert">
          <strong>{w("Cần chỉnh sửa", "Changes requested")}</strong>
          <br />
          {r.reason}
        </p>
      )}
      {latest && (
        <section className="studio-panel">
          <h2>
            {w("Bản mới trên hệ thống", "Latest saved version")} ·{" "}
            {latest.record.revision}
          </h2>
          <div className="studio-compare">
            <div>
              <h3>{w("Đang sửa", "Your edits")}</h3>
              <p>{input.title}</p>
              <pre>{input.body}</pre>
            </div>
            <div>
              <h3>{w("Đã lưu", "Saved")}</h3>
              <p>{latest.record.input.title}</p>
              <pre>{latest.record.input.body}</pre>
            </div>
          </div>
          <div className="studio-actions">
            <button
              onClick={() => {
                setDetail(latest);
                setConfirmedSave(undefined);
                setInput(latest.record.input);
                setLatest(undefined);
                setError("");
                setRefreshNeeded(false);
              }}
            >
              {w("Dùng bản đã lưu", "Use saved version")}
            </button>
            {editable && (
              <button
                onClick={() => {
                  setDetail(latest);
                  setConfirmedSave(undefined);
                  setLatest(undefined);
                  setError("");
                  setRefreshNeeded(false);
                }}
              >
                {w("Giữ phần đang sửa để lưu lại", "Keep edits for a new save")}
              </button>
            )}
          </div>
        </section>
      )}
      <nav
        className="studio-stepper"
        aria-label={w("Các bước biên tập", "Editing steps")}
      >
        <ol>
          {labels.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                aria-current={i === step ? "step" : undefined}
                onClick={() => {
                  setStep(i);
                  setNotice("");
                }}
              >
                <span>{i + 1}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {!!issues.length && (
        <div className="studio-alert" role="alert">
          <strong>
            {w("Cần bổ sung trước khi tiếp tục", "Complete these fields")}
          </strong>
          <ul>
            {issues.map((issue, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    setStep(fieldStep(issue.field));
                    setFocusField(issue.field);
                  }}
                >
                  {issue.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form
        className="studio-panel studio-editor"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (editable && check(false)) command("save", { input });
        }}
      >
        <h2 tabIndex={-1}>{labels[step]}</h2>
        <fieldset
          disabled={!editable || busy || uncertain}
          className="studio-fields"
        >
          {step === 0 && (
            <>
              <div className="studio-two-col">
                {textField("title", w("Tên nội dung", "Title"))}
                {textField(
                  "slug",
                  w("Đường dẫn", "URL slug"),
                  false,
                  w(
                    "Chữ thường, số và dấu gạch ngang. Giữ nguyên sau khi xuất bản.",
                    "Lowercase letters, numbers and hyphens. Fixed after publication.",
                  ),
                )}
                {textField(
                  "track",
                  w("Hướng học", "Track"),
                  false,
                  w(
                    "Ví dụ: dsa, ai-engineer, web-developer.",
                    "For example: dsa, ai-engineer, web-developer.",
                  ),
                )}
                <Field label={w("Ngôn ngữ nội dung", "Content language")}>
                  <select
                    value={input.locale}
                    disabled={!!r.liveRevision}
                    onChange={(e) =>
                      update("locale", e.target.value as "vi" | "en")
                    }
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                  </select>
                </Field>
              </div>
              {textField(
                "outcome",
                w("Mục tiêu học tập", "Learning outcome"),
                true,
              )}
              {textField(
                "rights",
                w("Nguồn & quyền sử dụng", "Source & rights"),
                true,
              )}
            </>
          )}
          {step === 1 && (
            <>
              {textField(
                "body",
                input.kind === "challenge"
                  ? w("Đề bài", "Problem statement")
                  : w("Nội dung", "Content"),
                true,
                w(
                  "Đoạn văn cách nhau bằng một dòng trống.",
                  "Separate paragraphs with a blank line.",
                ),
              )}
            </>
          )}
          {step === 2 && (
            <>
              {["project", "lab"].includes(input.kind) && (
                <ProjectFields
                  value={input.project}
                  onChange={(value) => update("project", value)}
                />
              )}
              {input.kind === "challenge" && (
                <>
                  <div
                    className="studio-tabs"
                    role="group"
                    aria-label={w("Chi tiết đề", "Problem details")}
                  >
                    {["examples", "constraints", "starters"].map((key, i) => (
                      <button
                        type="button"
                        key={key}
                        aria-pressed={tab === key}
                        onClick={() => setTab(key)}
                      >
                        {
                          [
                            w("Ví dụ", "Examples"),
                            w("Ràng buộc", "Constraints"),
                            w("Mã khởi đầu", "Starter code"),
                          ][i]
                        }
                      </button>
                    ))}
                  </div>
                  <Field label={w("Độ khó", "Difficulty")}>
                    <select
                      value={input.difficulty}
                      onChange={(e) =>
                        update(
                          "difficulty",
                          e.target.value as StudioInput["difficulty"],
                        )
                      }
                    >
                      <option value="beginner">
                        {w("Cơ bản", "Beginner")}
                      </option>
                      <option value="intermediate">
                        {w("Trung bình", "Intermediate")}
                      </option>
                      <option value="advanced">
                        {w("Nâng cao", "Advanced")}
                      </option>
                    </select>
                  </Field>
                  {tab === "examples" && (
                    <>
                      {input.examples.map((example, i) => (
                        <fieldset className="studio-nested" key={i}>
                          <legend>
                            {w("Ví dụ", "Example")} {i + 1}
                          </legend>
                          {(["input", "output", "explanation"] as const).map(
                            (key) => (
                              <Field
                                key={key}
                                label={
                                  key === "input"
                                    ? "Input"
                                    : key === "output"
                                      ? "Output"
                                      : w("Giải thích", "Explanation")
                                }
                              >
                                <textarea
                                  rows={3}
                                  value={example[key]}
                                  onChange={(e) =>
                                    update(
                                      "examples",
                                      input.examples.map((x, j) =>
                                        j === i
                                          ? { ...x, [key]: e.target.value }
                                          : x,
                                      ),
                                    )
                                  }
                                />
                              </Field>
                            ),
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              update(
                                "examples",
                                input.examples.filter((_, j) => j !== i),
                              )
                            }
                          >
                            {w("Bỏ ví dụ", "Remove example")}
                          </button>
                        </fieldset>
                      ))}
                      <button
                        type="button"
                        disabled={input.examples.length >= 10}
                        onClick={() =>
                          update("examples", [
                            ...input.examples,
                            { input: "", output: "", explanation: "" },
                          ])
                        }
                      >
                        + {w("Thêm ví dụ", "Add example")}
                      </button>
                    </>
                  )}
                  {tab === "constraints" && (
                    <>
                      {textField(
                        "constraints",
                        w("Ràng buộc của đề", "Problem constraints"),
                        true,
                      )}
                      <p className="studio-muted">
                        {w(
                          "Đề đăng để người học tự luyện. Chưa hỗ trợ chạy và chấm mã.",
                          "Learners can practice independently. Execution and grading are unavailable.",
                        )}
                      </p>
                    </>
                  )}
                  {tab === "starters" && (
                    <>
                      {input.starters.map((starter, i) => (
                        <fieldset key={i} className="studio-nested">
                          <legend>
                            {w("Mã khởi đầu", "Starter code")} {i + 1}
                          </legend>
                          <Field
                            label={w(
                              "Ngôn ngữ lập trình",
                              "Programming language",
                            )}
                          >
                            <select
                              value={starter.language}
                              onChange={(e) =>
                                update(
                                  "starters",
                                  input.starters.map((x, j) =>
                                    i === j
                                      ? {
                                          ...x,
                                          language: e.target
                                            .value as typeof x.language,
                                        }
                                      : x,
                                  ),
                                )
                              }
                            >
                              {[
                                "javascript",
                                "typescript",
                                "python",
                                "java",
                              ].map((l) => (
                                <option key={l}>{l}</option>
                              ))}
                            </select>
                          </Field>
                          <Field label={w("Mã nguồn", "Source code")}>
                            <textarea
                              className="studio-code"
                              rows={8}
                              value={starter.source}
                              onChange={(e) =>
                                update(
                                  "starters",
                                  input.starters.map((x, j) =>
                                    j === i
                                      ? { ...x, source: e.target.value }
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
                                "starters",
                                input.starters.filter((_, j) => i !== j),
                              )
                            }
                          >
                            {w("Bỏ mã khởi đầu", "Remove starter")}
                          </button>
                        </fieldset>
                      ))}
                      <button
                        type="button"
                        disabled={input.starters.length >= 4}
                        onClick={() => {
                          const language = (
                            [
                              "javascript",
                              "typescript",
                              "python",
                              "java",
                            ] as const
                          ).find(
                            (l) =>
                              !input.starters.some((s) => s.language === l),
                          );
                          if (language)
                            update("starters", [
                              ...input.starters,
                              { language, source: "" },
                            ]);
                        }}
                      >
                        + {w("Thêm ngôn ngữ", "Add language")}
                      </button>
                    </>
                  )}
                </>
              )}
              {input.kind === "roadmap" && (
                <>
                  <p className="studio-muted">
                    {w(
                      "Mỗi bước có mục tiêu, nội dung và các bước cần học trước.",
                      "Each step has an outcome, content and prerequisites.",
                    )}
                  </p>
                  {input.nodes.map((node, i) => {
                    const set = (value: Partial<typeof node>) =>
                      update(
                        "nodes",
                        input.nodes.map((n, j) =>
                          i === j ? { ...n, ...value } : n,
                        ),
                      );
                    return (
                      <fieldset className="studio-nested" key={i}>
                        <legend>
                          {w("Bước học", "Learning step")} {i + 1}
                        </legend>
                        <div className="studio-two-col">
                          <Field label={w("Tên bước học", "Step title")}>
                            <input
                              value={node.title}
                              onChange={(e) => set({ title: e.target.value })}
                            />
                          </Field>
                          <Field
                            label={w("Mã bước", "Step key")}
                            hint={w(
                              "Dùng để liên kết các bước học.",
                              "Used to connect learning steps.",
                            )}
                          >
                            <input
                              value={node.id}
                              onChange={(e) => set({ id: e.target.value })}
                            />
                          </Field>
                        </div>
                        <Field label={w("Mục tiêu của bước", "Step outcome")}>
                          <textarea
                            value={node.outcome}
                            onChange={(e) => set({ outcome: e.target.value })}
                          />
                        </Field>
                        <Field label={w("Cần học trước", "Prerequisites")}>
                          <select
                            multiple
                            value={node.prerequisites}
                            onChange={(e) =>
                              set({
                                prerequisites: Array.from(
                                  e.target.selectedOptions,
                                ).map((o) => o.value),
                              })
                            }
                          >
                            {input.nodes
                              .filter((n) => n.id !== node.id)
                              .map((n, j) => (
                                <option key={j} value={n.id}>
                                  {n.title || n.id}
                                </option>
                              ))}
                          </select>
                        </Field>
                        <label className="studio-check">
                          <input
                            type="checkbox"
                            checked={node.optional}
                            onChange={(e) =>
                              set({ optional: e.target.checked })
                            }
                          />
                          {w("Bước tùy chọn", "Optional step")}
                        </label>
                        <ContentPicker
                          linkedNames={Object.fromEntries(
                            detail.previewDependencies.map((d) => [
                              d.id,
                              d.title ?? "",
                            ]),
                          )}
                          maxSelected={STUDIO_NODE_LINK_LIMIT}
                          selected={node.contentIds}
                          exclude={id}
                          onChange={(ids) => set({ contentIds: ids })}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              "nodes",
                              input.nodes.filter((_, j) => i !== j),
                            )
                          }
                        >
                          {w("Bỏ bước học", "Remove step")}
                        </button>
                      </fieldset>
                    );
                  })}
                  <button
                    type="button"
                    disabled={input.nodes.length >= 60}
                    onClick={() =>
                      update("nodes", [
                        ...input.nodes,
                        {
                          id: `step-${crypto.randomUUID().slice(0, 8)}`,
                          title: "",
                          outcome: "",
                          prerequisites: [],
                          contentIds: [],
                          optional: false,
                        },
                      ])
                    }
                  >
                    + {w("Thêm bước học", "Add learning step")}
                  </button>
                </>
              )}
              <section className="studio-related">
                <h3>{w("Nội dung liên quan", "Related content")}</h3>
                <ContentPicker
                  linkedNames={Object.fromEntries(
                    detail.previewDependencies.map((d) => [
                      d.id,
                      d.title ?? "",
                    ]),
                  )}
                  selected={input.relatedIds}
                  exclude={id}
                  onChange={(ids) => update("relatedIds", ids)}
                />
              </section>
            </>
          )}
        </fieldset>
        {step === 3 && (
          <ContentView
            input={input}
            dependencies={detail.previewDependencies}
          />
        )}
        {step === 4 && (
          <>
            <p>
              {editable
                ? w(
                    "Gửi bản đã lưu cho người duyệt. Mọi thay đổi sau đó cần được duyệt lại.",
                    "Send the saved version for review. Later edits require another review.",
                  )
                : w(
                    "Xem lại nội dung trước khi duyệt hoặc xuất bản.",
                    "Check the preview before approving or publishing.",
                  )}
            </p>
            <ul className="studio-checklist">
              {validatePublication(input).length ? (
                validatePublication(input).map((i, key) => (
                  <li key={key}>{en ? i.en : i.message}</li>
                ))
              ) : (
                <li>
                  {w(
                    "Đã đủ thông tin bắt buộc.",
                    "Required information is complete.",
                  )}
                </li>
              )}
            </ul>
            {editable && r.status === "draft" && (
              <button
                className="primary"
                type="button"
                disabled={busy || dirty || uncertain || refreshNeeded}
                onClick={() => {
                  if (check(true)) command("submit");
                }}
              >
                {w("Gửi duyệt", "Request review")}
              </button>
            )}
            {dirty && (
              <p>
                {w(
                  "Lưu nháp trước khi gửi duyệt.",
                  "Save the draft before requesting review.",
                )}
              </p>
            )}
            {reviewer && r.status === "review" && (
              <section className="studio-decision">
                <h3>{w("Quyết định duyệt", "Review decision")}</h3>
                <Field label={w("Lý do yêu cầu sửa", "Reason for changes")}>
                  <textarea
                    value={reason}
                    maxLength={1000}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </Field>
                <div className="studio-actions">
                  <button
                    type="button"
                    disabled={
                      busy ||
                      uncertain ||
                      refreshNeeded ||
                      reason.trim().length < 5
                    }
                    onClick={() => command("return", { reason })}
                  >
                    {w("Yêu cầu sửa", "Request changes")}
                  </button>
                  <button
                    className="primary"
                    type="button"
                    disabled={busy || uncertain || refreshNeeded}
                    onClick={() =>
                      command("approve", {
                        expectedDependencyKeys: detail.previewDependencies.map(
                          (d) => d.key,
                        ),
                      })
                    }
                  >
                    {w("Duyệt nội dung", "Approve content")}
                  </button>
                </div>
              </section>
            )}
            {publisher &&
              r.status === "approved" &&
              r.liveRevision !== r.revision && (
                <section className="studio-decision">
                  <p>
                    {w(
                      "Xuất bản bản đã duyệt để người học xem. Bản công khai hiện tại được giữ trong lịch sử.",
                      "Publish the approved version for learners. The current public version stays in history.",
                    )}
                  </p>
                  <button
                    className="primary"
                    type="button"
                    disabled={busy || uncertain || refreshNeeded}
                    onClick={() => command("publish")}
                  >
                    {w("Xuất bản", "Publish")}
                  </button>
                </section>
              )}
          </>
        )}
        <div className="studio-form-footer">
          <button
            type="button"
            disabled={step === 0 || busy}
            onClick={() => setStep((s) => s - 1)}
          >
            {w("Quay lại", "Back")}
          </button>
          <span>{step + 1} / 5</span>
          <button
            type="button"
            disabled={step === 4 || busy}
            onClick={() => {
              if (step < 3) {
                const currentIssues = validatePublication(input)
                  .filter((i) => fieldStep(i.field) === step)
                  .map((i) => ({
                    field: i.field,
                    message: en ? i.en : i.message,
                  }));
                setIssues(currentIssues);
                if (currentIssues.length) {
                  setFocusField(currentIssues[0]!.field);
                  return;
                }
              }
              setStep((s) => s + 1);
            }}
          >
            {w("Tiếp tục", "Next")}
          </button>
        </div>
      </form>
      <section className="studio-panel">
        <h2>{w("Bản đã xuất bản", "Published versions")}</h2>
        {detail.publications.length ? (
          <ul className="studio-events">
            {detail.publications.map((p) => (
              <li key={p.revision}>
                <div>
                  <strong>
                    {w("Phiên bản", "Version")} {p.revision}
                  </strong>
                  <small>
                    {new Date(p.publishedAtMs).toLocaleString(
                      en ? "en-US" : "vi-VN",
                    )}
                  </small>
                </div>
                <div className="studio-actions">
                  <Link
                    className="button"
                    target="_blank"
                    rel="noopener noreferrer"
                    to={`/published/${id}--${p.revision}`}
                  >
                    {w("Xem bản này", "View version")}
                  </Link>
                  {editable && (
                    <button
                      disabled={busy || dirty || uncertain || refreshNeeded}
                      onClick={() => {
                        setStep(0);
                        command("restore", { restoreRevision: p.revision });
                      }}
                    >
                      {w("Tạo nháp phục hồi", "Restore to draft")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>{w("Chưa xuất bản.", "Not published yet.")}</p>
        )}
        {detail.publicationsCursor && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const older = await studioApi.detail(
                  id,
                  detail.publicationsCursor!,
                );
                setDetail((current) =>
                  current
                    ? {
                        ...current,
                        publications: [
                          ...current.publications,
                          ...older.publications,
                        ],
                        publicationsCursor: older.publicationsCursor,
                      }
                    : current,
                );
              } catch (e) {
                setError(studioError(e, en));
              } finally {
                setBusy(false);
              }
            }}
          >
            {w("Xem bản cũ hơn", "Older versions")}
          </button>
        )}
        {r.liveRevision && (
          <Link
            className="button"
            target="_blank"
            rel="noopener noreferrer"
            to={contentPath(input)}
          >
            {w("Mở trang công khai", "Open public page")} ↗
          </Link>
        )}
      </section>
    </>
  );
}
function ContentPicker({
  selected,
  exclude,
  onChange,
  maxSelected = STUDIO_DEPENDENCY_LIMIT,
  linkedNames = {},
}: {
  selected: string[];
  maxSelected?: number;
  linkedNames?: Record<string, string>;
  exclude: string;
  onChange: (ids: string[]) => void;
}) {
  const { w, en } = useWords();
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState<StudioList>(),
    [cursor, setCursor] = useState<StudioList["cursor"]>(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    setError("");
    setPage(undefined);
    void studioApi
      .list({
        publishedOnly: true,
        search: query,
        ...(cursor ? { cursor } : {}),
      })
      .then((d) => {
        if (alive) {
          setPage(d);
          setNames((current) => ({
            ...current,
            ...Object.fromEntries(d.items.map((r) => [r.id, r.title])),
          }));
        }
      })
      .catch((e) => {
        if (alive) setError(studioError(e, en));
      });
    return () => {
      alive = false;
    };
  }, [query, cursor, retry]);
  return (
    <div className="studio-picker">
      <Field label={w("Tìm nội dung đã xuất bản", "Find published content")}>
        <input
          value={search}
          maxLength={80}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Field>
      <div className="studio-actions">
        <button
          type="button"
          onClick={() => {
            setCursor(null);
            setQuery(search);
            setRetry((x) => x + 1);
          }}
        >
          {w("Tìm nội dung", "Find content")}
        </button>
        {page?.cursor && (
          <button type="button" onClick={() => setCursor(page.cursor)}>
            {w("Xem tiếp", "Next results")}
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!page && !error && (
        <LoadingState label={w("Đang tìm nội dung…", "Finding content…")} />
      )}
      {page && !page.items.length && (
        <p>
          {w(
            "Chưa có nội dung đã xuất bản phù hợp.",
            "No matching published content.",
          )}
        </p>
      )}
      <ul className="studio-picker-options">
        {page?.items
          .filter((r) => r.id !== exclude && !!r.liveRevision)
          .map((r) => (
            <li key={r.id}>
              <label className="studio-check">
                <input
                  type="checkbox"
                  checked={selected.includes(r.id)}
                  disabled={
                    !selected.includes(r.id) && selected.length >= maxSelected
                  }
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...selected, r.id]
                        : selected.filter((id) => id !== r.id),
                    )
                  }
                />
                {r.title}
              </label>
            </li>
          ))}
      </ul>
      <p className="studio-muted">
        {w(
          `Chọn tối đa ${maxSelected} mục; mỗi bài hoặc roadmap có tối đa 20 nội dung liên kết.`,
          `Choose up to ${maxSelected} items; each item or roadmap supports 20 unique links.`,
        )}
      </p>
      {selected.length > 0 && (
        <div className="studio-selected">
          <strong>{w("Đã chọn", "Selected")}</strong>
          {selected.map((id) => (
            <button
              type="button"
              key={id}
              onClick={() => onChange(selected.filter((v) => v !== id))}
            >
              {names[id] ||
                linkedNames[id] ||
                w("Nội dung đã liên kết", "Linked content")}{" "}
              ×
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
