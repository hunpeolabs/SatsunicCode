import { useState, useEffect } from "react";
import { Field, useWords } from "../ui";
import { useResource, ResourceState, type Page } from "./Management";
export default function StaffPicker({
  kind,
  track,
  resourceId,
  value,
  onChange,
}: {
  kind: "project" | "support";
  track: string;
  resourceId?: string;
  value: string;
  onChange: (uid: string, expiresAtMs?: number) => void;
}) {
  const { w } = useWords(),
    [cursor, setCursor] = useState<string>(),
    [chosen, setChosen] = useState<{ uid: string; name: string }>(),
    r = useResource<Page<{ uid: string; name: string; expiresAtMs: number }>>(
      "listAssignableStudioStaff",
      {
        kind,
        track,
        ...(resourceId ? { resourceId } : {}),
        ...(cursor ? { cursor } : {}),
      },
    );
  useEffect(() => {
    setCursor(undefined);
    setChosen(undefined);
  }, [kind, track, resourceId]);
  return (
    <>
      <Field
        label={
          kind === "project"
            ? w("Người chấm", "Reviewer")
            : w("Người phụ trách", "Assignee")
        }
      >
        <select
          value={value}
          onChange={(e) => {
            const person = r.value?.items.find((u) => u.uid === e.target.value);
            setChosen(person);
            onChange(e.target.value, person?.expiresAtMs);
          }}
        >
          <option value="">{w("Chọn người", "Choose a person")}</option>
          {chosen?.uid === value &&
            !r.value?.items.some((u) => u.uid === value) && (
              <option value={value}>{chosen.name}</option>
            )}
          {r.value?.items.map((u) => (
            <option key={u.uid} value={u.uid}>
              {u.name}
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
      {r.value?.cursor && (
        <button type="button" onClick={() => setCursor(r.value!.cursor!)}>
          {w("Xem thêm người", "More people")}
        </button>
      )}
      {cursor && (
        <button type="button" onClick={() => setCursor(undefined)}>
          {w("Về đầu danh sách", "First page")}
        </button>
      )}
    </>
  );
}
