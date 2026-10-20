import { featureLabel } from "../../growth/labels";
import { useState } from "react";
import { useWords, PageHeading } from "../ui";
import GrowthOverview from "./GrowthOverview";
import UserDirectory from "./UserDirectory";
import FeedbackInbox from "../feedback/FeedbackInbox";
import { styles } from "./GrowthCharts";
export default function GrowthWorkspace({
  tracks,
  view = "growth",
  canReadLearners = false,
}: {
  tracks: string[];
  view?: "growth" | "users" | "feedback";
  canReadLearners?: boolean;
}) {
  const { w, en } = useWords(),
    scopes = tracks.includes("*")
      ? [
          "global",
          "dsa",
          "ai-builder",
          "roadmaps",
          "projects",
          "interviews",
          "ask",
        ]
      : tracks.filter((t) =>
          [
            "dsa",
            "ai-builder",
            "roadmaps",
            "projects",
            "interviews",
            "ask",
          ].includes(t),
        ),
    [selected, setSelected] = useState<string>(),
    scope = selected && scopes.includes(selected) ? selected : scopes[0];
  if (!scope)
    return (
      <p role="status">
        {w(
          "Chưa có quyền xem thống kê cho mục này.",
          "You do not have analytics access for this area.",
        )}
      </p>
    );
  return (
    <>
      {view === "feedback" && (
        <PageHeading
          title={w("Góp ý", "Feedback")}
          description={w("Xem và xử lý góp ý.", "Review and triage feedback.")}
        />
      )}
      {view === "users" && (
        <PageHeading
          title={w("Người dùng", "Users")}
          description={w(
            "Tra cứu hồ sơ và tiến độ học tập.",
            "Find profiles and learning progress.",
          )}
        />
      )}
      <div className={styles.filters}>
        <label>
          {w("Phạm vi", "Scope")}
          <select
            value={scope}
            onChange={(e) => {
              if (
                window.dispatchEvent(
                  new Event("growth:before-scope-change", { cancelable: true }),
                )
              )
                setSelected(e.target.value);
            }}
          >
            {scopes.map((s) => (
              <option key={s} value={s}>
                {featureLabel(s, en)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {view === "feedback" ? (
        <FeedbackInbox key={scope} scope={scope} />
      ) : view === "users" ? (
        <UserDirectory key={scope} scope={scope} />
      ) : (
        <GrowthOverview
          key={scope}
          scope={scope}
          canReadLearners={canReadLearners}
        />
      )}
    </>
  );
}
