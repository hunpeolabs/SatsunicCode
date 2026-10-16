import { confirmLeave } from "./components/Management";
import { useState, useEffect } from "react";
import type {
  Contribution,
  SalaryInput,
} from "../../../../packages/contracts/src/community";
import { normalizeSalary } from "../../../../packages/domain/src/compensation";
import { fieldLabels, values } from "../features/community/moderation-labels";
import { statusLabel } from "../features/community/shared";
import { useLanguage } from "../i18n";
import { Field, useWords } from "./ui";
import {
  DataTable,
  Tabs,
  useCommand,
  useResource,
  ResourceState,
  Pager,
  useCursor,
  commandId,
  type Page,
} from "./components/Management";
export default function StudioCommunity({
  salary = false,
}: {
  salary?: boolean;
}) {
  const { w } = useWords(),
    { t } = useLanguage(),
    [kind, setKind] = useState<Contribution["kind"]>(
      salary ? "salary" : "company",
    ),
    [status, setStatus] = useState("PENDING_MODERATION"),
    [id, setId] = useState<string>(),
    cursor = useCursor(),
    r = useResource<
      Page<{
        id: string;
        title: string | null;
        revision: number;
        status: Contribution["status"];
      }>
    >("listStudioCommunity", {
      kind,
      status,
      ...(cursor.cursor ? { cursor: cursor.cursor } : {}),
    });
  return (
    <>
      <h1>
        {w(
          salary ? "Thu nhập" : "Công ty & đánh giá",
          salary ? "Compensation" : "Companies & reviews",
        )}
      </h1>
      {!salary && (
        <Tabs
          value={kind}
          onChange={(v) => {
            if (!confirmLeave()) return;
            setKind(v as typeof kind);
            setId(undefined);
            cursor.reset();
          }}
          tabs={[
            ["company", w("Công ty", "Companies")],
            ["review", w("Đánh giá", "Reviews")],
            ["report", w("Báo cáo", "Reports")],
          ]}
        />
      )}{" "}
      {id ? (
        <CommunityDetail
          key={`${kind}-${id}`}
          id={id}
          kind={kind}
          onBack={() => {
            setId(undefined);
            r.reload();
          }}
        />
      ) : (
        <>
          <Field label={w("Trạng thái", "Status")}>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                cursor.reset();
              }}
            >
              {[
                "PENDING_MODERATION",
                "APPEALED",
                "PUBLISHED",
                "CHANGES_REQUESTED",
                "REJECTED",
                "REMOVED",
              ].map((s) => (
                <option key={s} value={s}>
                  {s === "PUBLISHED" && kind === "report"
                    ? w("Đã chấp nhận báo cáo", "Report upheld")
                    : t(statusLabel[s]!)}
                </option>
              ))}
            </select>
          </Field>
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
                    label: w("Nội dung", "Content"),
                    render: (x) => x.title || w("Đóng góp", "Contribution"),
                  },
                  {
                    label: w("Trạng thái", "Status"),
                    render: (x) =>
                      kind === "report" && x.status === "PUBLISHED"
                        ? w("Đã xử lý", "Report upheld")
                        : t(statusLabel[x.status]!),
                  },
                  {
                    label: w("Thao tác", "Action"),
                    render: (x) => (
                      <button onClick={() => setId(x.id)}>
                        {w("Xem & quyết định", "Review & decide")}
                      </button>
                    ),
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
function CommunityDetail({
  id,
  kind,
  onBack,
}: {
  id: string;
  kind: Contribution["kind"];
  onBack: () => void;
}) {
  const { w, en } = useWords(),
    { t } = useLanguage(),
    r = useResource<{
      item: Contribution & { companyName: string | null };
      history: {
        action: string;
        decision: string | null;
        reason: string | null;
        atMs: number | null;
      }[];
      impact: {
        snapshotAvailable?: boolean;
        reportedReview?: {
          headline: string;
          pros: string;
          cons: string;
        } | null;
      } | null;
      logoBase64: string | null;
    }>("getStudioCommunityCase", { id, kind }),
    a = useCommand(),
    [tab, setTab] = useState("content"),
    [decision, setDecision] = useState("PUBLISHED"),
    [reason, setReason] = useState("");
  useEffect(() => {
    setDecision(
      r.value?.item.status === "PUBLISHED" ? "CHANGES_REQUESTED" : "PUBLISHED",
    );
  }, [r.value?.item.status]);
  return (
    <>
      <button
        onClick={() => {
          if (confirmLeave()) onBack();
        }}
      >
        {w("Về danh sách", "Back to list")}
      </button>
      <ResourceState
        error={r.error}
        refreshing={r.refreshing}
        loading={!r.value}
        reload={r.reload}
      />
      {r.value && (
        <>
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              ["content", w("Nội dung", "Content")],
              ["impact", w("Tác động", "Impact")],
              ["history", w("Lịch sử", "History")],
            ]}
          />
          <section className="studio-panel">
            {tab === "content" && (
              <>
                {r.value.logoBase64 && (
                  <img
                    className="studio-logo"
                    alt={String(
                      (r.value.item.input as { name?: string }).name ?? "Logo",
                    )}
                    src={`data:image/png;base64,${r.value.logoBase64}`}
                  />
                )}
                <dl className="community-moderation-data">
                  {Object.entries(r.value.item.input)
                    .filter(
                      ([k]) => k !== "acknowledged" && k !== "logoUploadId",
                    )
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>
                          {k === "companyId"
                            ? w("Công ty", "Company")
                            : fieldLabels[k]
                              ? t(fieldLabels[k])
                              : w(
                                  "Thông tin bổ sung",
                                  "Additional information",
                                )}
                        </dt>
                        <dd>
                          {k === "companyId"
                            ? (r.value!.item.companyName ??
                              w(
                                "Chưa có tên công ty",
                                "Company name unavailable",
                              ))
                            : v === null
                              ? w("Chưa biết", "Unknown")
                              : typeof v === "string" && values[v]
                                ? t(values[v])
                                : typeof v === "number"
                                  ? new Intl.NumberFormat(
                                      en ? "en-US" : "vi-VN",
                                      {
                                        useGrouping:
                                          k !== "reportingYear" && k !== "year",
                                      },
                                    ).format(v)
                                  : String(v)}
                        </dd>
                      </div>
                    ))}
                </dl>
                {r.value.item.reason && <p>{r.value.item.reason}</p>}
              </>
            )}
            {tab === "impact" && (
              <>
                {kind === "salary" ? (
                  <>
                    <h2>{w("Lương cơ bản theo năm", "Annual base salary")}</h2>
                    <p>
                      {new Intl.NumberFormat(en ? "en-US" : "vi-VN", {
                        style: "currency",
                        currency: (r.value.item.input as SalaryInput).currency,
                        maximumFractionDigits: 0,
                      }).format(
                        normalizeSalary(r.value.item.input as SalaryInput)
                          .annualBase,
                      )}
                    </p>
                    <p>
                      {r.value.impact?.snapshotAvailable
                        ? w(
                            "Hiện có bảng tổng hợp công khai. Quyết định này không có nghĩa bảng đã thay đổi.",
                            "A public aggregate is available. This decision does not imply the aggregate changed.",
                          )
                        : w(
                            "Chưa có bảng tổng hợp công khai cho nhóm này.",
                            "No public aggregate is available for this cohort.",
                          )}
                    </p>
                    <p>
                      {w(
                        "Bảng công khai cần ít nhất 10 người khác nhau và đủ điều kiện bảo vệ riêng tư.",
                        "Public aggregates require at least 10 distinct contributors and privacy checks.",
                      )}
                    </p>
                  </>
                ) : kind === "report" ? (
                  <>
                    <p>
                      {w(
                        "Chấp nhận báo cáo sẽ gỡ đánh giá bị báo cáo nếu vẫn công khai.",
                        "Upholding a report removes the reported review if it remains public.",
                      )}
                    </p>
                    {r.value.impact?.reportedReview ? (
                      <>
                        <h3>{r.value.impact.reportedReview.headline}</h3>
                        <p>{r.value.impact.reportedReview.pros}</p>
                        <p>{r.value.impact.reportedReview.cons}</p>
                      </>
                    ) : (
                      <p>
                        {w(
                          "Đánh giá không còn công khai.",
                          "The review is no longer public.",
                        )}
                      </p>
                    )}
                  </>
                ) : (
                  <p>
                    {w(
                      kind === "company"
                        ? "Hồ sơ và logo được hiển thị trong danh sách công ty sau khi duyệt."
                        : "Duyệt sẽ công khai đánh giá và cập nhật điểm tổng hợp. Yêu cầu sửa hoặc từ chối sẽ ẩn đánh giá.",
                      kind === "company"
                        ? "After approval, the profile and logo appear in the company directory."
                        : "Approval publishes the review and updates its aggregate. Requesting changes or rejecting hides the review.",
                    )}
                  </p>
                )}
              </>
            )}
            {tab === "history" && (
              <DataTable
                rows={r.value.history}
                columns={[
                  {
                    label: w("Quyết định", "Decision"),
                    render: (x) =>
                      kind === "report" && x.decision === "PUBLISHED"
                        ? w("Đã xử lý", "Report upheld")
                        : x.decision && statusLabel[x.decision]
                          ? t(statusLabel[x.decision]!)
                          : w("Đã lưu", "Saved"),
                  },
                  {
                    label: w("Lý do", "Reason"),
                    render: (x) => x.reason ?? "—",
                  },
                  {
                    label: w("Thời điểm", "Time"),
                    render: (x) =>
                      x.atMs
                        ? new Date(x.atMs).toLocaleString(
                            en ? "en-US" : "vi-VN",
                          )
                        : w("Chưa biết", "Unknown"),
                  },
                ]}
              />
            )}
          </section>
          {["PENDING_MODERATION", "APPEALED", "PUBLISHED"].includes(
            r.value.item.status,
          ) &&
            !(
              r.value.item.status === "PUBLISHED" &&
              ["company", "report"].includes(kind)
            ) && (
              <form
                className="studio-panel"
                onSubmit={(e) => {
                  e.preventDefault();
                  void a.execute(
                    "changeStudioCommunity",
                    {
                      requestId: commandId(),
                      action: "moderate",
                      kind,
                      id,
                      revision: r.value!.item.revision,
                      decision,
                      reason,
                    },
                    () => {
                      r.reload();
                      setReason("");
                    },
                  );
                }}
              >
                <fieldset disabled={a.busy}>
                  <Field label={w("Quyết định", "Decision")}>
                    <select
                      value={decision}
                      onChange={(e) => setDecision(e.target.value)}
                    >
                      {r.value.item.status !== "PUBLISHED" && (
                        <option value="PUBLISHED">
                          {kind === "report"
                            ? w("Chấp nhận báo cáo", "Uphold report")
                            : w("Duyệt", "Approve")}
                        </option>
                      )}
                      <option value="CHANGES_REQUESTED">
                        {r.value.item.status === "PUBLISHED"
                          ? w("Yêu cầu sửa và ẩn", "Request changes & hide")
                          : w("Yêu cầu sửa", "Request changes")}
                      </option>
                      <option value="REJECTED">
                        {r.value.item.status === "PUBLISHED"
                          ? w("Từ chối và ẩn", "Reject & hide")
                          : w("Từ chối", "Reject")}
                      </option>
                    </select>
                  </Field>
                  <Field
                    label={w(
                      "Lý do · Người đóng góp sẽ đọc được",
                      "Reason · Visible to the contributor",
                    )}
                  >
                    <textarea
                      required
                      minLength={5}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
                  <button>{w("Lưu quyết định", "Save decision")}</button>
                </fieldset>
              </form>
            )}
          {a.messages}
        </>
      )}
    </>
  );
}
