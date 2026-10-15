import { useState } from "react";
import {
  emptyProject,
  type ProjectDefinition,
} from "../../../../../packages/domain/src/studio-projects";
import { Field, useWords } from "../ui";
import { Tabs } from "./Management";
export default function ProjectFields({
  value,
  onChange,
}: {
  value?: ProjectDefinition;
  onChange: (v: ProjectDefinition) => void;
}) {
  const { w } = useWords(),
    [tab, setTab] = useState("milestones"),
    p = value ?? emptyProject();
  const update = <K extends keyof ProjectDefinition>(
    key: K,
    value: ProjectDefinition[K],
  ) => onChange({ ...p, [key]: value });
  return (
    <section>
      <Field label={w("Môi trường làm bài", "Working environment")}>
        <textarea
          rows={4}
          maxLength={6000}
          value={p.environment}
          onChange={(e) => update("environment", e.target.value)}
        />
      </Field>
      <Field label={w("Repo tham khảo", "Reference repository")} hint="HTTPS">
        <input
          type="url"
          value={p.repository}
          onChange={(e) => update("repository", e.target.value)}
        />
      </Field>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          ["milestones", w("Mốc hoàn thành", "Milestones")],
          ["files", w("Tệp khởi đầu", "Starter files")],
          ["rubric", w("Tiêu chí chấm", "Review criteria")],
          ["policy", w("Điều kiện đạt", "Completion rules")],
        ]}
      />
      {tab === "milestones" && (
        <>
          {p.milestones.map((m, i) => (
            <fieldset key={i}>
              <legend>
                {w("Mốc", "Milestone")} {i + 1}
              </legend>

              <Field label={w("Tên mốc", "Title")}>
                <input
                  maxLength={160}
                  value={m.title}
                  onChange={(e) =>
                    update(
                      "milestones",
                      p.milestones.map((x, j) =>
                        i === j ? { ...x, title: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <Field label={w("Yêu cầu", "Instructions")}>
                <textarea
                  value={m.instructions}
                  maxLength={4000}
                  onChange={(e) =>
                    update(
                      "milestones",
                      p.milestones.map((x, j) =>
                        i === j ? { ...x, instructions: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  const linked = p.outcomes.some((o) => o.milestoneId === m.id);
                  if (
                    linked &&
                    !window.confirm(
                      w(
                        "Bỏ mốc này và các kết quả liên quan?",
                        "Remove this milestone and its linked outcomes?",
                      ),
                    )
                  )
                    return;
                  onChange({
                    ...p,
                    milestones: p.milestones.filter((x) => x.id !== m.id),
                    outcomes: p.outcomes.filter((o) => o.milestoneId !== m.id),
                  });
                }}
              >
                {w("Bỏ mốc", "Remove milestone")}
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            disabled={p.milestones.length >= 30}
            onClick={() =>
              update("milestones", [
                ...p.milestones,
                {
                  id: crypto.randomUUID(),
                  title: "",
                  instructions: "",
                },
              ])
            }
          >
            + {w("Thêm mốc", "Add milestone")}
          </button>
        </>
      )}
      {tab === "files" && (
        <>
          {p.files.map((f, i) => (
            <fieldset key={i}>
              <Field label={w("Tên tệp", "File name")}>
                <input
                  value={f.name}
                  onChange={(e) =>
                    update(
                      "files",
                      p.files.map((x, j) =>
                        i === j ? { ...x, name: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <Field label={w("Nội dung", "Content")}>
                <textarea
                  rows={8}
                  maxLength={12000}
                  value={f.source}
                  onChange={(e) =>
                    update(
                      "files",
                      p.files.map((x, j) =>
                        i === j ? { ...x, source: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <button
                type="button"
                onClick={() =>
                  update(
                    "files",
                    p.files.filter((_, j) => i !== j),
                  )
                }
              >
                {w("Bỏ tệp", "Remove file")}
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            disabled={p.files.length >= 10}
            onClick={() =>
              update("files", [
                ...p.files,
                { name: `starter-${p.files.length + 1}.txt`, source: "" },
              ])
            }
          >
            + {w("Thêm tệp", "Add file")}
          </button>
        </>
      )}
      {tab === "rubric" && (
        <>
          {p.criteria.map((c, i) => (
            <fieldset key={i}>
              <Field label={w("Tên tiêu chí", "Criterion")}>
                <input
                  value={c.title}
                  maxLength={160}
                  onChange={(e) =>
                    update(
                      "criteria",
                      p.criteria.map((x, j) =>
                        i === j ? { ...x, title: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <Field label={w("Thế nào là đạt?", "What meets this criterion?")}>
                <textarea
                  maxLength={2000}
                  value={c.description}
                  onChange={(e) =>
                    update(
                      "criteria",
                      p.criteria.map((x, j) =>
                        i === j ? { ...x, description: e.target.value } : x,
                      ),
                    )
                  }
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  if (
                    p.outcomes.some((o) => o.requiredCriteria.includes(c.id)) &&
                    !window.confirm(
                      w(
                        "Bỏ tiêu chí này khỏi các kết quả liên quan?",
                        "Remove this criterion from linked outcomes?",
                      ),
                    )
                  )
                    return;
                  onChange({
                    ...p,
                    criteria: p.criteria.filter((x) => x.id !== c.id),
                    outcomes: p.outcomes.map((o) => ({
                      ...o,
                      requiredCriteria: o.requiredCriteria.filter(
                        (id) => id !== c.id,
                      ),
                    })),
                  });
                }}
              >
                {w("Bỏ tiêu chí", "Remove criterion")}
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            disabled={p.criteria.length >= 30}
            onClick={() =>
              update("criteria", [
                ...p.criteria,
                {
                  id: crypto.randomUUID(),
                  title: "",
                  description: "",
                },
              ])
            }
          >
            + {w("Thêm tiêu chí", "Add criterion")}
          </button>
          <p>
            {w(
              "Kết quả chấm: Đạt, Đạt một phần, Chưa đạt hoặc Chưa quan sát được.",
              "Review results: Met, Partially met, Not met or Not observed.",
            )}
          </p>
        </>
      )}
      {tab === "policy" && (
        <>
          {p.outcomes.map((o, i) => {
            const change = (v: Partial<typeof o>) =>
              update(
                "outcomes",
                p.outcomes.map((x, j) => (i === j ? { ...x, ...v } : x)),
              );
            return (
              <fieldset key={i}>
                <Field label={w("Kỹ năng", "Skill key")}>
                  <input
                    value={o.skill}
                    onChange={(e) => change({ skill: e.target.value })}
                  />
                </Field>
                <Field label={w("Mốc tương ứng", "Milestone")}>
                  <select
                    value={o.milestoneId}
                    onChange={(e) => change({ milestoneId: e.target.value })}
                  >
                    <option value="">
                      {w("Chọn mốc", "Choose milestone")}
                    </option>
                    {p.milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title || m.id}
                      </option>
                    ))}
                  </select>
                </Field>
                <p>{w("Tiêu chí bắt buộc", "Required criteria")}</p>
                {p.criteria.map((c) => (
                  <label key={c.id} className="studio-check">
                    <input
                      type="checkbox"
                      checked={o.requiredCriteria.includes(c.id)}
                      onChange={(e) =>
                        change({
                          requiredCriteria: e.target.checked
                            ? [...o.requiredCriteria, c.id]
                            : o.requiredCriteria.filter((id) => id !== c.id),
                        })
                      }
                    />
                    {c.title || c.id}
                  </label>
                ))}
                <label className="studio-check">
                  <input
                    type="checkbox"
                    checked={o.requiresArtifact}
                    onChange={(e) =>
                      change({ requiresArtifact: e.target.checked })
                    }
                  />
                  {w("Cần tệp minh chứng", "Artifact required")}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    update(
                      "outcomes",
                      p.outcomes.filter((_, j) => i !== j),
                    )
                  }
                >
                  {w("Bỏ kết quả", "Remove outcome")}
                </button>
              </fieldset>
            );
          })}
          <button
            type="button"
            disabled={p.outcomes.length >= 30}
            onClick={() =>
              update("outcomes", [
                ...p.outcomes,
                {
                  id: crypto.randomUUID(),
                  skill: "",
                  milestoneId: p.milestones[0]?.id ?? "",
                  requiredCriteria: [],
                  requiresArtifact: true,
                },
              ])
            }
          >
            + {w("Thêm kết quả", "Add outcome")}
          </button>
          <p>
            {w(
              "Chỉ ghi nhận kết quả khi các tiêu chí bắt buộc đều đạt và có đủ minh chứng.",
              "An outcome is recorded only when every required criterion is met and evidence is ready.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
