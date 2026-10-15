import { useWords } from "./ui";
import { useResource, ResourceState, DataTable } from "./components/Management";
export default function ManagementOverview({
  onOpen,
}: {
  onOpen: (view: string) => void;
}) {
  const { w, en } = useWords(),
    r = useResource<{
      checkedAtMs: number;
      queues: { key: string; count: number | null; source: string }[];
      expiresAtMs: number;
    }>("getStudioManagementOverview", {});
  return (
    <section>
      <h2>{w("Việc cần xử lý", "Work queues")}</h2>
      <ResourceState error={r.error} loading={!r.value} reload={r.reload} />
      {r.value && (
        <>
          <div
            className="studio-queue-chart"
            role="region"
            aria-label={w(
              "Số việc cần xử lý theo mục",
              "Pending work by section",
            )}
          >
            {r.value.queues.map((q) => (
              <button key={q.key} onClick={() => onOpen(q.key)}>
                <span>
                  {q.key === "projects"
                    ? w("Bài nộp dự án", "Project submissions")
                    : w("Yêu cầu hỗ trợ", "Support requests")}
                </span>
                <span
                  className="studio-queue-bar"
                  style={{
                    width: `${q.count === null ? 100 : Math.max(0, Math.min(100, q.count))}%`,
                  }}
                />
                <strong>{q.count ?? w("Trên 100", "Over 100")}</strong>
              </button>
            ))}
          </div>
          <details>
            <summary>{w("Xem bảng dữ liệu", "View data table")}</summary>
            <DataTable
              rows={r.value.queues}
              columns={[
                {
                  label: w("Mục", "Section"),
                  render: (q) =>
                    q.key === "projects"
                      ? w("Dự án", "Projects")
                      : w("Hỗ trợ", "Support"),
                },
                {
                  label: w("Đang chờ", "Pending"),
                  render: (q) => q.count ?? w("Trên 100", "Over 100"),
                },
              ]}
            />
          </details>
          <p className="studio-muted">
            {w(
              "Nguồn: bài nộp và yêu cầu trong phạm vi của bạn.",
              "Source: submissions and requests within your scope.",
            )}{" "}
            {new Date(r.value.checkedAtMs).toLocaleString(
              en ? "en-US" : "vi-VN",
            )}
          </p>
          <p>
            {w("Quyền hết hạn", "Access expires")}:{" "}
            {new Date(r.value.expiresAtMs).toLocaleString(
              en ? "en-US" : "vi-VN",
            )}
          </p>
        </>
      )}
    </section>
  );
}
