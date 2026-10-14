import { useState } from "react";
import { useWords } from "../ui";
import { useResource, ResourceState } from "./Management";
export default function VersionHistory({
  name,
  data,
  onRestore,
  disabled,
}: {
  name: string;
  data: Record<string, unknown>;
  onRestore: (revision: number) => void;
  disabled: boolean;
}) {
  const { w } = useWords(),
    [beforeRevision, setBeforeRevision] = useState<number>(),
    [stack, setStack] = useState<(number | undefined)[]>([]),
    r = useResource<{
      versions: { revision: number }[];
      versionsCursor: number | null;
    }>(name, { ...data, ...(beforeRevision ? { beforeRevision } : {}) });
  return (
    <details>
      <summary>{w("Phiên bản đã phát hành", "Released versions")}</summary>
      <ResourceState error={r.error} loading={!r.value} reload={r.reload} />
      {r.value?.versions.map((v) => (
        <p key={v.revision}>
          {w("Phiên bản", "Version")} {v.revision}{" "}
          <button disabled={disabled} onClick={() => onRestore(v.revision)}>
            {w("Tạo nháp phục hồi", "Restore as draft")}
          </button>
        </p>
      ))}
      <button
        disabled={!stack.length}
        onClick={() => {
          setBeforeRevision(stack.at(-1));
          setStack((s) => s.slice(0, -1));
        }}
      >
        {w("Mới hơn", "Newer")}
      </button>
      <button
        disabled={!r.value?.versionsCursor}
        onClick={() => {
          setStack((s) => [...s, beforeRevision]);
          setBeforeRevision(r.value!.versionsCursor!);
        }}
      >
        {w("Cũ hơn", "Older")}
      </button>
    </details>
  );
}
