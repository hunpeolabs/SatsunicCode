import { auditModules } from "./components/audit-scope";
import { useScopeLabels } from "./components/scope-labels";
import { useState } from "react";
import type {
  ManagementGrant,
  StudioAuditEvent,
} from "../../../../packages/domain/src/studio-management";
import { Field, useWords, PageHeading } from "./ui";
import {
  DataTable,
  Tabs,
  useResource,
  ResourceState,
  Pager,
  useCursor,
  type Page,
} from "./components/Management";
export default function StudioOperations({
  management,
}: {
  management: ManagementGrant;
}) {
  const scopeLabels = useScopeLabels();
  const modules = auditModules(management);
  const { w, en } = useWords(),
    [tab, setTab] = useState(
      management.permissions.includes("operations") ? "operations" : "audit",
    ),
    [module, setModule] = useState(modules[0] ?? ""),
    [orgId, setOrgId] = useState(management.orgs[0] ?? ""),
    [action, setAction] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    cursor = useCursor();
  const activeModule = modules.includes(module) ? module : (modules[0] ?? "");
  const audit = useResource<Page<StudioAuditEvent>>(
      "listStudioAudit",
      {
        module: activeModule,
        ...(["interviews", "access"].includes(activeModule) ? { orgId } : {}),
        ...(action ? { action } : {}),
        ...(from ? { fromMs: new Date(from).getTime() } : {}),
        ...(to ? { toMs: new Date(to).getTime() + 86400000 } : {}),
        ...(cursor.cursor ? { cursor: cursor.cursor } : {}),
      },
      "",
      tab === "audit" && !!activeModule,
    ),
    ops = useResource<{
      checkedAtMs: number;
      environment: string;
      studio: boolean;
      appCheck: string;
      provider: string;
      accessExpiresAtMs: number;
      importsComplete: boolean;
      imports: {
        id: string;
        total: number;
        succeeded: number;
        unknown: number;
      }[];
    }>(
      "getStudioOperations",
      {},
      "",
      tab === "operations" && management.permissions.includes("operations"),
    );
  const moduleLabels: Record<string, string> = {
    "project-work": w("Bài nộp dự án", "Project submissions"),
    "project-review": w("Chấm dự án", "Project reviews"),
    interviews: w("Phỏng vấn", "Interviews"),
    community: w("Cộng đồng", "Community"),
    salary: w("Thu nhập", "Compensation"),
    support: w("Hỗ trợ", "Support"),
    site: w("Trang chủ", "Homepage"),
    assets: w("Tệp", "Files"),
    import: w("Nhập dữ liệu", "Imports"),
    access: w("Quyền truy cập", "Access"),
    progress: w("Tiến độ", "Progress"),
  };
  const actionLabels: Record<string, string> = {
    save: w("Lưu nháp", "Save draft"),
    submit: w("Gửi duyệt", "Request review"),
    approve: w("Duyệt", "Approve"),
    publish: w("Xuất bản", "Publish"),
    release: w("Phát hành", "Release"),
    assign: w("Phân công", "Assign"),
    review: w("Chấm bài", "Review"),
    correct: w("Sửa kết quả", "Correct review"),
    open: w("Mở yêu cầu", "Open request"),
    close: w("Đóng yêu cầu", "Close request"),
    reopen: w("Mở lại", "Reopen"),
    note: w("Ghi phản hồi", "Reply"),
    upload: w("Tải tệp", "Upload"),
    propose: w("Đề xuất quyền", "Propose access"),
    reject: w("Từ chối", "Reject"),
    redeem: w("Nhận quyền", "Redeem access"),
    link: w("Tạo link", "Create link"),
    "revoke-link": w("Thu hồi link", "Revoke link"),
    "dry-run": w("Kiểm tra tệp nhập", "Validate import"),
    begin: w("Bắt đầu dự án", "Start project"),
    update: w("Cập nhật", "Update"),
    enroll: w("Tham gia lộ trình", "Enroll"),
  };
  return (
    <>
      <PageHeading
        title={w("Hoạt động", "Activity")}
        description={w(
          "Tra cứu thay đổi và kết quả xử lý.",
          "Review changes and processing results.",
        )}
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          ["audit", w("Nhật ký", "Activity")],
          ...(management.permissions.includes("operations")
            ? [["operations", w("Vận hành", "Operations")] as [string, string]]
            : []),
        ]}
      />
      {tab === "operations" ? (
        <>
          <ResourceState
            error={ops.error}
            refreshing={ops.refreshing}
            loading={!ops.value}
            reload={ops.reload}
          />
          {ops.value && (
            <>
              <section className="studio-panel">
                <h2>{w("Trạng thái môi trường", "Environment status")}</h2>
                <dl className="studio-data-grid">
                  <dt>{w("Môi trường", "Environment")}</dt>
                  <dd>
                    {ops.value.environment === "emulator"
                      ? w("Local emulator", "Local emulator")
                      : w("Đã cấu hình", "Configured")}
                  </dd>
                  <dt>Studio</dt>
                  <dd>
                    {ops.value.studio
                      ? w("Đã mở", "Enabled")
                      : w("Chưa mở", "Disabled")}
                  </dd>
                  <dt>App Check</dt>
                  <dd>
                    {ops.value.appCheck === "local"
                      ? w("Kiểm thử local", "Local testing")
                      : w("Bắt buộc", "Enforced")}
                  </dd>
                  <dt>{w("Dịch vụ bên ngoài", "External providers")}</dt>
                  <dd>{w("Chưa xác minh", "Not verified")}</dd>
                  <dt>{w("Kiểm tra lúc", "Checked at")}</dt>
                  <dd>
                    {new Date(ops.value.checkedAtMs).toLocaleString(
                      en ? "en-US" : "vi-VN",
                    )}
                  </dd>
                </dl>
                <button onClick={ops.reload}>
                  {w("Kiểm tra lại", "Refresh")}
                </button>
              </section>
              <h2>{w("Tác vụ nhập của bạn", "Your import jobs")}</h2>
              <DataTable
                rows={ops.value.imports}
                columns={[
                  {
                    label: w("Tác vụ", "Job"),
                    render: (x) => x.id.slice(0, 8),
                  },
                  {
                    label: w("Đã nhập / tổng", "Imported / total"),
                    render: (x) => `${x.succeeded}/${x.total}`,
                  },
                  {
                    label: w("Chưa xác nhận", "Unconfirmed"),
                    render: (x) => x.unknown,
                  },
                ]}
              />
              {!ops.value.importsComplete && (
                <p>
                  {w(
                    "Chỉ hiển thị 20 tác vụ đầu.",
                    "Showing the first 20 jobs.",
                  )}
                </p>
              )}
            </>
          )}
        </>
      ) : !activeModule ? (
        <p>
          {w(
            "Bạn chưa có quyền xem nhật ký của mục nào.",
            "You do not have access to activity logs.",
          )}
        </p>
      ) : (
        <>
          <div className="studio-toolbar">
            <Field label={w("Mục quản lý", "Module")}>
              <select
                value={activeModule}
                onChange={(e) => {
                  setModule(e.target.value);
                  cursor.reset();
                }}
              >
                {Object.entries(moduleLabels)
                  .filter(([key]) => modules.includes(key))
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </select>
            </Field>
            {["interviews", "access"].includes(activeModule) && (
              <Field label={w("Tổ chức", "Organization")}>
                <select
                  value={orgId}
                  onChange={(e) => {
                    setOrgId(e.target.value);
                    cursor.reset();
                  }}
                >
                  {management.orgs.map((o) => (
                    <option key={o} value={o}>
                      {scopeLabels.org(o)} · {o}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label={w("Thao tác", "Action")}>
              <select
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  cursor.reset();
                }}
              >
                <option value="">{w("Tất cả", "All")}</option>
                {Object.entries(actionLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={w("Từ ngày", "From")}>
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  cursor.reset();
                }}
              />
            </Field>
            <Field label={w("Đến ngày", "To")}>
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  cursor.reset();
                }}
              />
            </Field>
          </div>
          <ResourceState
            error={audit.error}
            refreshing={audit.refreshing}
            loading={!audit.value}
            reload={audit.reload}
          />
          {audit.value && (
            <>
              <DataTable
                rows={audit.value.items}
                columns={[
                  {
                    label: w("Thao tác", "Action"),
                    render: (x) =>
                      actionLabels[x.action] ?? w("Thay đổi", "Change"),
                  },
                  {
                    label: w("Phiên bản", "Revision"),
                    render: (x) => x.revision,
                  },
                  {
                    label: w("Thời điểm", "Time"),
                    render: (x) =>
                      new Date(x.atMs).toLocaleString(en ? "en-US" : "vi-VN"),
                  },
                ]}
              />
              <Pager
                cursor={audit.value.cursor}
                canBack={cursor.canBack}
                onBack={cursor.back}
                onNext={() => cursor.next(audit.value!.cursor)}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
