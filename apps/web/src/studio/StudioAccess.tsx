import { useScopeLabels } from "./components/scope-labels";
import { confirmLeave } from "./components/Management";
import { useEffect, useRef, useState } from "react";
import { type ManagementGrant } from "../../../../packages/domain/src/studio-management";
import { Field, useWords, PageHeading } from "./ui";
import {
  DataTable,
  Tabs,
  Stepper,
  useCommand,
  useResource,
  ResourceState,
  commandId,
  type Page,
  useCursor,
  Pager,
} from "./components/Management";
export const permissionLabels: Record<string, [string, string]> = {
  "project-dispatch": ["Phân công dự án", "Project assignment"],
  "project-review": ["Chấm dự án", "Project review"],
  "interview-edit": ["Soạn phỏng vấn", "Interview authoring"],
  "interview-review": ["Duyệt phỏng vấn", "Interview review"],
  "interview-release": ["Phát hành phỏng vấn", "Interview release"],
  community: ["Duyệt cộng đồng", "Community moderation"],
  salary: ["Duyệt thu nhập", "Compensation moderation"],
  "support-dispatch": ["Phân công hỗ trợ", "Support assignment"],
  support: ["Hỗ trợ", "Support"],
  "site-edit": ["Sửa trang chủ", "Homepage editing"],
  "site-review": ["Duyệt trang chủ", "Homepage review"],
  "site-publish": ["Xuất bản trang chủ", "Homepage publishing"],
  assets: ["Quản lý tệp", "File management"],
  import: ["Nhập dữ liệu", "Imports"],
  access: ["Quản lý quyền", "Access management"],
  operations: ["Xem vận hành", "Operations"],
  "growth-read": ["Xem tăng trưởng", "Growth analytics"],
  "learners-read": ["Xem người dùng", "Learner directory"],
  "feedback-manage": ["Xử lý góp ý", "Feedback management"],
};
interface Proposal {
  targetName?: string;
  currentGrant?: ManagementGrant | null;
  id: string;
  targetUid: string;
  proposerUid: string;
  approvedBy?: string;
  action: string;
  grant: ManagementGrant;
  revision: number;
  status: string;
  reason: string;
}
export default function StudioAccess({
  management,
  uid,
}: {
  management: ManagementGrant;
  uid: string;
}) {
  const scopeLabels = useScopeLabels();
  const formRef = useRef<HTMLFormElement>(null);
  const { w, en } = useWords(),
    [tab, setTab] = useState("staff"),
    [step, setStep] = useState(0),
    [formError, setFormError] = useState(""),
    [focusAttempt, setFocusAttempt] = useState(0),
    staffCursor = useCursor(),
    requestCursor = useCursor(),
    [identifier, setIdentifier] = useState(""),
    [targetName, setTargetName] = useState(""),
    [reviewed, setReviewed] = useState<string[]>([]),
    staff = useResource<
      Page<{ uid: string; name: string; grant: ManagementGrant }>
    >(
      "listStudioStaff",
      {
        ...(staffCursor.cursor ? { cursor: staffCursor.cursor } : {}),
      },
      "",
      tab === "staff",
    ),
    requests = useResource<Page<Proposal>>(
      "listStudioAccessRequests",
      {
        ...(requestCursor.cursor ? { cursor: requestCursor.cursor } : {}),
      },
      "",
      tab === "requests",
    ),
    a = useCommand(),
    [target, setTarget] = useState(""),
    [targetRevision, setTargetRevision] = useState(0),
    [action, setAction] = useState("grant"),
    [permissions, setPermissions] = useState<ManagementGrant["permissions"]>(
      [],
    ),
    [tracks, setTracks] = useState<string[]>([]),
    [orgs, setOrgs] = useState<string[]>([]),
    [expires, setExpires] = useState(
      new Date(Math.min(management.expiresAtMs, Date.now() + 30 * 86400000))
        .toISOString()
        .slice(0, 16),
    ),
    [reason, setReason] = useState(""),
    [link, setLink] = useState("");
  useEffect(() => {
    if (tab !== "proposal") return;
    formRef.current
      ?.querySelector<HTMLElement>(
        `[data-step="${step}"] input, [data-step="${step}"] textarea, [data-step="${step}"] h2`,
      )
      ?.focus();
  }, [step, tab, formError, focusAttempt]);
  function changeAccount(uid: string) {
    setStep(0);
    setFormError("");
    setTarget(uid);
    setIdentifier(staff.value?.items.find((s) => s.uid === uid)?.name ?? uid);
    setTargetName(staff.value?.items.find((s) => s.uid === uid)?.name ?? uid);
    const grant = staff.value?.items.find((s) => s.uid === uid)?.grant;
    setTargetRevision(grant?.revision ?? 0);
    setPermissions(grant?.permissions ?? []);
    setTracks(grant?.tracks ?? []);
    setOrgs(grant?.orgs ?? []);
  }
  const steps = [
    w("Người nhận", "Recipient"),
    w("Quyền & phạm vi", "Tasks & scope"),
    w("Thời hạn & lý do", "Expiry & reason"),
    w("Xem lại", "Review"),
  ];
  function invalidStep() {
    if (!target || target === uid) return 0;
    if (!permissions.length || !tracks.length) return 1;
    const until = new Date(expires + "Z").getTime();
    if (
      !Number.isFinite(until) ||
      until <= Date.now() ||
      until > management.expiresAtMs ||
      reason.trim().length < 5 ||
      reason.length > 1000
    )
      return 2;
    return null;
  }
  function moveStep(next: number) {
    if (a.busy) return;
    const invalid = invalidStep();
    if ((next > step || next === 3) && invalid !== null && invalid < next) {
      setStep(invalid);
      setFocusAttempt((n) => n + 1);
      setFormError(
        invalid === 0
          ? w(
              "Chọn tài khoản khác bạn để tiếp tục.",
              "Choose another account to continue.",
            )
          : invalid === 1
            ? w("Chọn quyền và hướng học.", "Choose tasks and tracks.")
            : w(
                "Nhập lý do ít nhất 5 ký tự và thời hạn trong phạm vi quyền của bạn.",
                "Enter a reason of at least 5 characters and an expiry within your own access period.",
              ),
      );
      return;
    }
    setFormError("");
    setStep(next);
  }
  const reload = () => {
    staff.reload();
    requests.reload();
  };
  return (
    <>
      <PageHeading
        title={w("Đội ngũ", "Team")}
        description={w(
          "Vai trò và phạm vi công việc.",
          "Roles and work scopes.",
        )}
      />
      <p>
        {w(
          "Mỗi thay đổi cần người khác duyệt. Không thể tự cấp quyền.",
          "Each change requires independent approval. You cannot grant access to yourself.",
        )}
      </p>
      <Tabs
        value={tab}
        onChange={(v) => {
          if (confirmLeave()) setTab(v);
        }}
        tabs={[
          ["staff", w("Đội ngũ", "Team")],
          ["proposal", w("Đề xuất đổi quyền", "Propose access")],
          ["requests", w("Yêu cầu duyệt", "Approval requests")],
        ]}
      />
      {tab === "staff" && (
        <>
          <ResourceState
            error={staff.error}
            refreshing={staff.refreshing}
            loading={!staff.value}
            reload={staff.reload}
          />
          {staff.value && (
            <DataTable
              rows={staff.value.items}
              columns={[
                {
                  label: w("Tài khoản", "Account"),
                  render: (x) => (x.uid === uid ? w("Bạn", "You") : x.name),
                },
                {
                  label: w("Quyền", "Access"),
                  render: (x) =>
                    x.grant.permissions
                      .map((p) => permissionLabels[p]?.[en ? 1 : 0])
                      .join(", "),
                },
                {
                  label: w("Hết hạn", "Expires"),
                  render: (x) => (
                    <>
                      {new Date(x.grant.expiresAtMs).toLocaleString(
                        en ? "en-US" : "vi-VN",
                      )}
                      <small>
                        {!x.grant.active
                          ? w("Đã thu hồi", "Revoked")
                          : x.grant.expiresAtMs <= Date.now()
                            ? w("Đã hết hạn", "Expired")
                            : x.grant.expiresAtMs - Date.now() < 7 * 86400000
                              ? w("Sắp hết hạn", "Expires soon")
                              : w("Còn hiệu lực", "Active")}
                      </small>
                    </>
                  ),
                },
                {
                  label: w("Thao tác", "Action"),
                  render: (x) => (
                    <button
                      disabled={x.uid === uid}
                      onClick={() => {
                        changeAccount(x.uid);
                        setAction("grant");
                        setTab("proposal");
                      }}
                    >
                      {w("Đổi / gia hạn quyền", "Change / renew access")}
                    </button>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
      {tab === "staff" && staff.value && (
        <Pager
          cursor={staff.value.cursor}
          canBack={staffCursor.canBack}
          onBack={staffCursor.back}
          onNext={() => staffCursor.next(staff.value!.cursor)}
        />
      )}
      {tab === "proposal" && (
        <form
          noValidate
          ref={formRef}
          className="studio-panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (a.busy) return;
            if (step < 3) {
              moveStep(step + 1);
              return;
            }
            const invalid = invalidStep();
            if (invalid !== null) {
              moveStep(3);
              return;
            }
            const grant: ManagementGrant = {
              active: action === "grant",
              permissions,
              tracks,
              orgs,
              expiresAtMs: new Date(expires + "Z").getTime(),
              revision: targetRevision + 1,
            };
            void a.execute(
              "proposeStudioAccess",
              {
                requestId: commandId(),
                expectedRevision: targetRevision,
                targetUid: target,
                action,
                grant,
                reason,
              },
              () => {
                reload();
                setTab("requests");
              },
            );
          }}
        >
          <Stepper
            step={step}
            labels={steps}
            onChange={moveStep}
            disabled={a.busy}
          />
          {formError && (
            <p className="studio-alert" role="alert" id="studio-access-error">
              {formError}
            </p>
          )}
          <fieldset
            disabled={a.busy}
            className="studio-form-body"
            aria-describedby={formError ? "studio-access-error" : undefined}
          >
            <div hidden={step !== 0} data-step="0">
              <Field
                label={w("Email hoặc mã tài khoản", "Email or account ID")}
              >
                <input
                  required={step === 0}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setTarget("");
                    setTargetName("");
                  }}
                />
              </Field>
              <button
                type="button"
                disabled={a.busy || !identifier}
                onClick={() =>
                  void a.execute<{
                    uid: string;
                    name: string;
                    grant: ManagementGrant | null;
                  }>("lookupStudioAccount", { identifier }, (v) => {
                    setFormError("");
                    setTarget(v.uid);
                    setTargetName(v.name);
                    setTargetRevision(v.grant?.revision ?? 0);
                    setPermissions(v.grant?.permissions ?? []);
                    setTracks(v.grant?.tracks ?? []);
                    setOrgs(v.grant?.orgs ?? []);
                  })
                }
              >
                {w("Tìm tài khoản", "Find account")}
              </button>
              {targetName && <p>{targetName}</p>}
              <Field label={w("Thay đổi", "Change")}>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                >
                  <option value="grant">
                    {w("Cấp / gia hạn quyền", "Grant / renew access")}
                  </option>
                  <option value="revoke">
                    {w("Thu hồi quyền", "Revoke access")}
                  </option>
                </select>
              </Field>
            </div>
            <div hidden={step !== 1} data-step="1">
              <h2 tabIndex={-1}>{w("Việc được làm", "Allowed tasks")}</h2>
              <div className="studio-permission-grid">
                {(
                  [
                    [
                      w("Dự án", "Projects"),
                      ["project-dispatch", "project-review"],
                    ],
                    [
                      w("Phỏng vấn", "Interviews"),
                      [
                        "interview-edit",
                        "interview-review",
                        "interview-release",
                      ],
                    ],
                    [w("Cộng đồng", "Community"), ["community", "salary"]],
                    [w("Hỗ trợ", "Support"), ["support-dispatch", "support"]],
                    [
                      w("Tăng trưởng", "Growth"),
                      ["growth-read", "learners-read", "feedback-manage"],
                    ],
                    [
                      w("Trang chủ", "Homepage"),
                      ["site-edit", "site-review", "site-publish"],
                    ],
                    [
                      w("Công cụ & quyền", "Tools & access"),
                      ["assets", "import", "access", "operations"],
                    ],
                  ] as [string, ManagementGrant["permissions"]][]
                ).map(([label, tasks]) => {
                  const allowed = tasks.filter((p) =>
                    management.permissions.includes(p),
                  );
                  return allowed.length ? (
                    <fieldset key={label}>
                      <legend>{label}</legend>
                      {allowed.map((p) => (
                        <label className="studio-check" key={p}>
                          <input
                            type="checkbox"
                            checked={permissions.includes(p)}
                            disabled={action === "revoke"}
                            onChange={(e) =>
                              setPermissions((old) =>
                                e.target.checked
                                  ? [...old, p]
                                  : old.filter((x) => x !== p),
                              )
                            }
                          />
                          {permissionLabels[p]![en ? 1 : 0]}
                        </label>
                      ))}
                    </fieldset>
                  ) : null;
                })}
              </div>
              <h2>{w("Hướng học", "Tracks")}</h2>
              <div className="studio-choice-grid">
                {[
                  ...new Set([
                    ...management.tracks,
                    ...tracks,
                    ...(management.tracks.includes("*")
                      ? scopeLabels.trackIds
                      : []),
                  ]),
                ].map((t) => (
                  <label className="studio-check" key={t}>
                    <input
                      type="checkbox"
                      checked={tracks.includes(t)}
                      disabled={action === "revoke"}
                      onChange={(e) =>
                        setTracks((old) =>
                          e.target.checked
                            ? [...old, t]
                            : old.filter((x) => x !== t),
                        )
                      }
                    />
                    {scopeLabels.track(t)}
                  </label>
                ))}
              </div>
              <h2>{w("Tổ chức", "Organizations")}</h2>
              <div className="studio-choice-grid">
                {management.orgs.map((o) => (
                  <label className="studio-check" key={o}>
                    <input
                      type="checkbox"
                      checked={orgs.includes(o)}
                      disabled={action === "revoke"}
                      onChange={(e) =>
                        setOrgs((old) =>
                          e.target.checked
                            ? [...old, o]
                            : old.filter((x) => x !== o),
                        )
                      }
                    />
                    {scopeLabels.org(o)} <small>{o}</small>
                  </label>
                ))}
              </div>
            </div>
            <div hidden={step !== 2} data-step="2">
              <Field label={w("Hết hạn (UTC)", "Expires (UTC)")}>
                <input
                  type="datetime-local"
                  required={step === 2}
                  value={expires}
                  onChange={(e) => setExpires(e.target.value)}
                />
              </Field>
              <Field label={w("Lý do", "Reason")}>
                <textarea
                  required={step === 2}
                  minLength={5}
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
            </div>
            {step === 3 && (
              <section
                data-step="3"
                aria-label={w("Đề xuất quyền", "Access proposal")}
              >
                <h2 tabIndex={-1}>
                  {w("Kiểm tra trước khi gửi", "Review before submitting")}
                </h2>
                <dl className="studio-data-grid">
                  <dt>{w("Tài khoản", "Account")}</dt>
                  <dd>{targetName}</dd>
                  <dt>{w("Thay đổi", "Change")}</dt>
                  <dd>
                    {action === "revoke"
                      ? w("Thu hồi quyền", "Revoke access")
                      : w("Cấp / gia hạn quyền", "Grant / renew access")}
                  </dd>
                  <dt>{w("Quyền", "Tasks")}</dt>
                  <dd>
                    {permissions
                      .map((p) => permissionLabels[p]![en ? 1 : 0])
                      .join(", ")}
                  </dd>
                  <dt>{w("Hướng học", "Tracks")}</dt>
                  <dd>{tracks.map(scopeLabels.track).join(", ")}</dd>
                  <dt>{w("Tổ chức", "Organizations")}</dt>
                  <dd>
                    {orgs
                      .map((o) => `${scopeLabels.org(o)} · ${o}`)
                      .join(", ") || w("Không có", "None")}
                  </dd>
                  <dt>{w("Hết hạn (UTC)", "Expires (UTC)")}</dt>
                  <dd>
                    {new Date(expires + "Z").toLocaleString(
                      en ? "en-US" : "vi-VN",
                      { timeZone: "UTC" },
                    )}{" "}
                    UTC
                  </dd>
                  <dt>{w("Lý do", "Reason")}</dt>
                  <dd>{reason}</dd>
                </dl>
                <p>
                  {w(
                    "Quyền chỉ thay đổi sau khi người khác duyệt.",
                    "Access changes only after independent approval.",
                  )}
                </p>
              </section>
            )}
            <div className="studio-form-actions">
              {step > 0 && (
                <button type="button" onClick={() => moveStep(step - 1)}>
                  {w("Quay lại", "Back")}
                </button>
              )}
              <button type="submit" className="primary">
                {step === 3
                  ? w("Gửi đề xuất", "Submit proposal")
                  : w("Tiếp tục", "Continue")}
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {tab === "requests" && (
        <>
          <ResourceState
            error={requests.error}
            refreshing={requests.refreshing}
            loading={!requests.value}
            reload={requests.reload}
          />
          <Field label={w("Lý do quyết định", "Decision reason")}>
            <textarea
              value={reason}
              maxLength={1000}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          {requests.value && (
            <DataTable
              rows={requests.value.items}
              columns={[
                {
                  label: w("Tài khoản", "Account"),
                  render: (x) =>
                    x.targetName ?? w("Tài khoản đã chọn", "Selected account"),
                },
                {
                  label: w("Thay đổi", "Change"),
                  render: (x) => (
                    <>
                      {x.action === "revoke"
                        ? w("Thu hồi", "Revoke")
                        : w("Cấp / gia hạn", "Grant / renew")}
                      <small>{x.reason}</small>
                      <details>
                        <summary>
                          {w("Xem quyền đề xuất", "Review proposed access")}
                        </summary>
                        <p>
                          {w("Quyền", "Tasks")}:{" "}
                          {x.grant.permissions
                            .map((p) => permissionLabels[p]?.[en ? 1 : 0])
                            .join(", ")}
                        </p>
                        <p>
                          {w("Hướng học", "Tracks")}:{" "}
                          {x.grant.tracks
                            .map((t) => (t === "*" ? w("Tất cả", "All") : t))
                            .join(", ")}
                        </p>
                        <p>
                          {w("Tổ chức", "Organizations")}:{" "}
                          {x.grant.orgs.join(", ") || w("Không có", "None")}
                        </p>
                        <p>
                          {w("Hết hạn", "Expires")}:{" "}
                          {new Date(x.grant.expiresAtMs).toLocaleString(
                            en ? "en-US" : "vi-VN",
                          )}
                        </p>
                        <p>
                          {w("Quyền hiện tại", "Current tasks")}:{" "}
                          {x.currentGrant?.permissions
                            .map((p) => permissionLabels[p]?.[en ? 1 : 0])
                            .join(", ") || w("Chưa có", "None")}
                        </p>
                        {x.currentGrant && (
                          <p>
                            {w("Phạm vi hiện tại", "Current scope")}:{" "}
                            {x.currentGrant.tracks.join(", ")} ·{" "}
                            {x.currentGrant.orgs.join(", ") ||
                              w("Không có tổ chức", "No organizations")}{" "}
                            · {w("Hết hạn", "Expires")}{" "}
                            {new Date(
                              x.currentGrant.expiresAtMs,
                            ).toLocaleString(en ? "en-US" : "vi-VN")}
                          </p>
                        )}
                        <label className="studio-check">
                          <input
                            type="checkbox"
                            checked={reviewed.includes(`${x.id}-${x.revision}`)}
                            onChange={(e) =>
                              setReviewed((old) =>
                                e.target.checked
                                  ? [...old, `${x.id}-${x.revision}`]
                                  : old.filter(
                                      (id) => id !== `${x.id}-${x.revision}`,
                                    ),
                              )
                            }
                          />
                          {w(
                            "Đã kiểm tra phạm vi và thời hạn",
                            "I reviewed the scope and expiry",
                          )}
                        </label>
                      </details>
                    </>
                  ),
                },
                {
                  label: w("Trạng thái", "Status"),
                  render: (x) =>
                    x.status === "pending"
                      ? w("Chờ duyệt", "Pending")
                      : x.status === "approved"
                        ? w(
                            "Đã duyệt · Chờ nhận quyền",
                            "Approved · Awaiting redemption",
                          )
                        : x.status === "applied"
                          ? w("Đã áp dụng", "Applied")
                          : w("Từ chối", "Rejected"),
                },
                {
                  label: w("Thao tác", "Action"),
                  render: (x) => (
                    <div className="studio-actions">
                      {x.status === "pending" &&
                        x.proposerUid !== uid &&
                        x.targetUid !== uid && (
                          <>
                            <button
                              disabled={
                                a.busy ||
                                reason.length < 5 ||
                                !reviewed.includes(`${x.id}-${x.revision}`)
                              }
                              onClick={() =>
                                void a.execute(
                                  "decideStudioAccess",
                                  {
                                    requestId: commandId(),
                                    id: x.id,
                                    expectedRevision: x.revision,
                                    approve: true,
                                    reason,
                                  },
                                  reload,
                                )
                              }
                            >
                              {w("Duyệt", "Approve")}
                            </button>
                            <button
                              disabled={
                                a.busy ||
                                reason.length < 5 ||
                                !reviewed.includes(`${x.id}-${x.revision}`)
                              }
                              onClick={() =>
                                void a.execute(
                                  "decideStudioAccess",
                                  {
                                    requestId: commandId(),
                                    id: x.id,
                                    expectedRevision: x.revision,
                                    approve: false,
                                    reason,
                                  },
                                  reload,
                                )
                              }
                            >
                              {w("Từ chối", "Reject")}
                            </button>
                          </>
                        )}
                      {x.status === "approved" &&
                        (x.proposerUid === uid || x.approvedBy === uid) && (
                          <>
                            <button
                              disabled={a.busy}
                              onClick={() =>
                                void a.execute<{ id: string; token: string }>(
                                  "createStudioAccessLink",
                                  {
                                    requestId: commandId(),
                                    id: x.id,
                                    expectedRevision: x.revision,
                                  },
                                  (v) => {
                                    setLink(
                                      `${location.origin}/account/access?id=${v.id}#token=${v.token}`,
                                    );
                                    reload();
                                  },
                                )
                              }
                            >
                              {w("Tạo link nhận quyền", "Create access link")}
                            </button>
                            <button
                              disabled={a.busy}
                              onClick={() =>
                                void a.execute(
                                  "revokeStudioAccessLink",
                                  {
                                    requestId: commandId(),
                                    id: x.id,
                                    expectedRevision: x.revision,
                                  },
                                  () => {
                                    setLink("");
                                    reload();
                                  },
                                )
                              }
                            >
                              {w("Thu hồi link", "Revoke link")}
                            </button>
                          </>
                        )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
      {tab === "requests" && requests.value && (
        <Pager
          cursor={requests.value.cursor}
          canBack={requestCursor.canBack}
          onBack={requestCursor.back}
          onNext={() => requestCursor.next(requests.value!.cursor)}
        />
      )}
      {link && (
        <section className="studio-panel">
          <Field
            label={w(
              "Link nhận quyền · Chỉ gửi đúng người nhận",
              "Access link · Share only with the recipient",
            )}
          >
            <input readOnly value={link} />
          </Field>
          <button
            onClick={() =>
              void navigator.clipboard.writeText(link).catch(() => {})
            }
          >
            {w("Sao chép", "Copy")}
          </button>
          <p>
            {w(
              "Link dùng một lần, tối đa 24 giờ. Không lưu lại token trong nhật ký.",
              "Single use, up to 24 hours. Keep the token out of logs.",
            )}
          </p>
        </section>
      )}
      {a.messages}
    </>
  );
}
