import type { EditorialBatchScope } from "./dsa-publishing-batch";
import { useEffect, useRef, useState } from "react";
import type { StudioGrant } from "../../../../packages/domain/src/studio";
import type { DsaPublicArtifact } from "../../../../content/original/dsa/public-index-contract";
import { sameDsaBinding } from "../../../../packages/domain/src/studio-dsa";
import { canonicalPublicJson } from "../../../../packages/contracts/src/dsa-public";
import { useLanguage } from "../i18n";
import { loadDsaPublicArtifact } from "../features/workspace/dsa-public-loader";
import DsaProblemContent from "../features/workspace/DsaProblemContent";
import { editorialDetail, type BoundDetail } from "./dsa-publishing-client";
import {
  importEditorialManifest,
  sha256,
  type EditorialManifest,
} from "./dsa-publishing-manifest";
import {
  readEditorialJournal,
  type EditorialJournal,
} from "./dsa-publishing-journal";
import { useWords, WorkflowProgress } from "./ui";
import { auth } from "../firebase";
import {
  importEditorialPreflight,
  type EditorialPreflight,
} from "./dsa-publishing-preflight";
import {
  dispatchEditorialCommand,
  runEditorialBatch,
} from "./dsa-publishing-session";

export default function StudioDsaPublishing({
  uid,
  access,
  initialDetail,
  id,
}: {
  uid: string;
  access: StudioGrant;
  initialDetail?: BoundDetail;
  id?: string;
}) {
  const { w } = useWords();
  const { locale } = useLanguage();
  const [manifest, setManifest] = useState<EditorialManifest>();
  const [selected, setSelected] = useState(id ?? "");
  const [detail, setDetail] = useState(initialDetail);
  const [artifact, setArtifact] = useState<DsaPublicArtifact>();
  const [journal, setJournal] = useState<EditorialJournal>();
  const [actorHash, setActorHash] = useState("");
  const [preflight, setPreflight] = useState<EditorialPreflight>();
  const [confirmed, setConfirmed] = useState(false);
  const [batch, setBatch] = useState(false),
    [completed, setCompleted] = useState(0),
    [total, setTotal] = useState(0);
  const [timing, setTiming] = useState<number>();
  const [readbackPending, setReadbackPending] = useState(false);
  const stop = useRef(true);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const record = manifest?.records.find((r) => r.id === selected);
  const input = record?.input ?? detail?.record.input;
  const role = manifest?.actorMapping.find(
    (a) => a.uidSha256 === actorHash,
  )?.role;
  useEffect(() => {
    let alive = true;
    setManifest(undefined);
    setPreflight(undefined);
    setJournal(undefined);
    setActorHash("");
    void sha256(uid)
      .then(async (hash) => {
        const saved = await readEditorialJournal(hash);
        if (alive) {
          setActorHash(hash);
          setJournal(saved);
        }
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [uid]);
  useEffect(() => {
    const pause = () => {
      if (document.visibilityState !== "visible") stop.current = true;
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      stop.current = true;
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);
  useEffect(() => {
    let alive = true;
    setArtifact(undefined);
    setError(false);
    if (input)
      void loadDsaPublicArtifact(input.binding)
        .then((result) => {
          if (alive) {
            if (result.ok) setArtifact(result.artifact);
            else setError(true);
          }
        })
        .catch(() => {
          if (alive) setError(true);
        });
    return () => {
      alive = false;
    };
  }, [input]);
  async function refresh() {
    if (!selected || busy) return;
    setBusy(true);
    setError(false);
    try {
      const loaded = await editorialDetail(selected, uid);
      if (
        loaded.kind !== "bound" ||
        (record &&
          (!sameDsaBinding(
            record.input.binding,
            loaded.detail.record.input.binding,
          ) ||
            canonicalPublicJson(record.input) !==
              canonicalPublicJson(loaded.detail.record.input)))
      )
        throw Error("BOUND_DETAIL_MISMATCH");
      setDetail(loaded.detail);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  async function execute(retry: boolean, scope: EditorialBatchScope = "all") {
    if (busy || !manifest || !preflight || !role) return;
    setBusy(true);
    setError(false);
    setReadbackPending(false);
    stop.current = false;
    setBatch(!retry);
    try {
      if (retry) {
        if (!journal || journal.state !== "uncertain")
          throw Error("NO_UNCERTAIN_COMMAND");
        const sent = await dispatchEditorialCommand(
          uid,
          journal.command,
          preflight,
          true,
          manifest,
        );
        setTiming(sent.acknowledgementMs);
      } else
        await runEditorialBatch(
          uid,
          manifest,
          preflight,
          () => stop.current,
          (count, size, duration) => {
            setCompleted(count);
            setTotal(size);
            if (duration !== undefined) setTiming(duration);
          },
          scope,
        );
    } catch (e) {
      if (
        e instanceof Error &&
        e.message === "EDITORIAL_ACKNOWLEDGED_READBACK_PENDING"
      )
        setReadbackPending(true);
      else setError(true);
    } finally {
      stop.current = true;
      try {
        setJournal(await readEditorialJournal(actorHash));
      } catch {
        setError(true);
      }
      setBusy(false);
      setBatch(false);
    }
  }
  return (
    <section
      className="studio-dsa-workflow"
      aria-labelledby="dsa-publishing-heading"
    >
      <h1 id="dsa-publishing-heading">{w("Biên tập DSA", "DSA publishing")}</h1>
      <p>
        {w(
          "Mở gói nội dung đã duyệt để kiểm tra và xuất bản.",
          "Open an approved content package to check and publish it.",
        )}
      </p>
      <WorkflowProgress
        labels={[
          w("Chọn gói", "Choose package"),
          w("Kiểm tra", "Check"),
          w("Xử lý", "Process"),
        ]}
        current={!manifest ? 0 : !preflight ? 1 : 2}
      />
      <div className="studio-dsa-layout">
        <div className="studio-dsa-main">
          <section className="studio-panel">
            <h2>{w("Gói nội dung", "Content package")}</h2>
            <label>
              {w("Gói nội dung đã duyệt", "Approved content package")}
              <input
                type="file"
                accept="application/json,.json"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file || busy) return;
                  setBusy(true);
                  setError(false);
                  setManifest(undefined);
                  setPreflight(undefined);
                  setConfirmed(false);
                  void importEditorialManifest(file)
                    .then((value) => {
                      setManifest(value);
                      setPreflight(undefined);
                      setConfirmed(false);
                      setDetail(undefined);
                      setSelected(
                        id && value.records.some((r) => r.id === id)
                          ? id
                          : value.records[0]!.id,
                      );
                    })
                    .catch(() => setError(true))
                    .finally(() => setBusy(false));
                  event.target.value = "";
                }}
              />
            </label>
            {manifest && (
              <label>
                {w("Tệp xác nhận phát hành", "Release confirmation file")}
                <input
                  type="file"
                  accept="application/json,.json"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file || busy) return;
                    setBusy(true);
                    setError(false);
                    setPreflight(undefined);
                    setConfirmed(false);
                    void importEditorialPreflight(
                      file,
                      manifest,
                      auth.app.options.projectId ?? "",
                    )
                      .then(setPreflight)
                      .catch(() => setError(true))
                      .finally(() => setBusy(false));
                    event.target.value = "";
                  }}
                />
              </label>
            )}
            {busy && <p role="status">{w("Đang kiểm tra…", "Checking…")}</p>}
            {error && (
              <p role="alert">
                {w(
                  "Chưa xác minh được dữ liệu. Kiểm tra lại hoặc chọn đúng gói đã duyệt.",
                  "Could not verify the data. Check again or select the approved package.",
                )}
              </p>
            )}
            {readbackPending && (
              <p role="alert">
                {w(
                  "Đã nhận lệnh, nhưng chưa xác minh được bản công khai. Kiểm tra lại trước khi tiếp tục.",
                  "Command received; the published version is not yet verified. Check again before continuing.",
                )}
              </p>
            )}
          </section>
          <section className="studio-panel">
            <h2>{w("Kiểm tra nội dung", "Check content")}</h2>
            {manifest && (
              <label>
                {w("Bản ghi", "Record")}
                <select
                  value={selected}
                  disabled={busy}
                  onChange={(event) => {
                    setSelected(event.target.value);
                    setDetail(undefined);
                  }}
                >
                  {manifest.records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.input.title} · {r.input.locale.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button disabled={!selected || busy} onClick={() => void refresh()}>
              {w("Kiểm tra trạng thái", "Check status")}
            </button>
            {manifest && !role && (
              <p role="alert">
                {w(
                  "Tài khoản này không phải tác giả hoặc người duyệt của gói.",
                  "This account is not the package author or reviewer.",
                )}
              </p>
            )}
            {access.expiresAtMs <= Date.now() && (
              <p role="alert">
                {w(
                  "Quyền biên tập đã hết hạn.",
                  "Editorial access has expired.",
                )}
              </p>
            )}
            {!preflight && (
              <p role="status">
                {w(
                  "Chỉ xem. Cần tệp xác nhận phù hợp với bản phát hành để tiếp tục.",
                  "Read only. A matching release confirmation file is required to continue.",
                )}
              </p>
            )}
            {preflight && (
              <p>
                {w(
                  "Trạng thái tại thời điểm kiểm tra. Quyền và phiên bản được kiểm tra lại khi gửi lệnh.",
                  "Status at the time of checking. Each command checks access and version again.",
                )}{" "}
                {preflight.readTime}
              </p>
            )}
            {input && (
              <>
                <h2>{input.title}</h2>
                <p>
                  {input.locale.toUpperCase()} · {input.binding.revision}
                </p>
                {locale !== input.locale && (
                  <p>
                    {w(
                      "Đổi ngôn ngữ Studio ở đầu trang để xem đề bài đúng ngôn ngữ của bản ghi.",
                      "Switch the Studio language at the top of the page to preview this record’s problem language.",
                    )}
                  </p>
                )}
                <h3>{w("Quyền sử dụng", "Usage rights")}</h3>
                <p>{input.rights}</p>
                <h3>{w("Kết quả cần đạt", "Expected outcome")}</h3>
                <p>{input.outcome}</p>
                {detail && (
                  <p>
                    {detail.dsaPublication.current
                      ? w(
                          "Có phiên bản công khai; cần xác minh con trỏ và cả hai ngôn ngữ.",
                          "A public revision exists; verify its pointer and both locales.",
                        )
                      : detail.dsaPublication.pending
                        ? w(
                            "Đã staging; chưa xác minh xuất bản cả hai ngôn ngữ.",
                            "Staged; publication of both locales is not verified.",
                          )
                        : w(
                            "Chưa xác minh xuất bản.",
                            "Publication not verified.",
                          )}
                  </p>
                )}
                {artifact && (
                  <DsaProblemContent
                    key={`${input.binding.revision}:${input.locale}`}
                    artifact={artifact}
                  />
                )}
              </>
            )}
          </section>
        </div>
        <aside
          className="studio-panel studio-context"
          aria-label={w("Xử lý gói", "Process package")}
        >
          <h2>{w("Xử lý gói", "Process package")}</h2>
          <dl className="studio-context-data">
            <dt>{w("Số bài", "Records")}</dt>
            <dd>{manifest?.records.length ?? "—"}</dd>
            <dt>{w("Xác nhận", "Confirmation")}</dt>
            <dd>
              {preflight
                ? w("Đã kiểm tra", "Checked")
                : w("Chưa có", "Not provided")}
            </dd>
          </dl>
          {manifest && role && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {role === "author-editor"
                  ? w(
                      "Tôi xác nhận dùng gói đã duyệt để lưu và gửi duyệt bằng tài khoản tác giả này.",
                      "I confirm the approved package for save and submit using this author account.",
                    )
                  : w(
                      "Tôi đã xem gói nội dung đã duyệt và xác nhận duyệt, xuất bản bằng tài khoản độc lập này.",
                      "I reviewed the approved content package and confirm approval and publication using this independent account.",
                    )}
              </label>
              <p>
                {w(
                  "Chế độ cặp bài đầu tiên: VI và EN · 4 lệnh bằng tài khoản hiện tại.",
                  "First-pair mode: VI and EN · 4 commands for this account.",
                )}
              </p>
              <button
                disabled={
                  busy ||
                  !preflight ||
                  !confirmed ||
                  journal?.state === "uncertain" ||
                  !access.active ||
                  access.expiresAtMs <= Date.now()
                }
                onClick={() => void execute(false, "first-pair")}
              >
                {w(
                  "Chỉ xử lý cặp bài đầu tiên",
                  "Process first problem pair only",
                )}
              </button>
              <button
                disabled={
                  busy ||
                  !preflight ||
                  !confirmed ||
                  journal?.state === "uncertain" ||
                  !access.active ||
                  access.expiresAtMs <= Date.now()
                }
                onClick={() => void execute(false)}
              >
                {w("Bắt đầu / tiếp tục gói", "Start / resume package")}
              </button>
            </>
          )}
          {batch && (
            <button
              onClick={() => {
                stop.current = true;
              }}
            >
              {w("Dừng sau lệnh hiện tại", "Pause after current command")}
            </button>
          )}
          {total > 0 && (
            <p role="status">
              {completed} / {total}{" "}
              {w("lệnh đã xác nhận", "commands acknowledged")}
            </p>
          )}
          {timing !== undefined && (
            <p>
              {w("Thời gian phản hồi", "Response time")}: {timing.toFixed(2)} ms
              / {(timing / 1000).toFixed(3)} s
            </p>
          )}
          {journal?.state === "uncertain" && (
            <p role="alert">
              {w(
                "Chưa rõ kết quả. Kiểm tra lại hoặc gửi lại lệnh đã lưu bằng cùng tài khoản. Không tạo lệnh mới; gửi lại có thể thực hiện thao tác còn chờ.",
                "Outcome unknown. Check again or resend the saved command with the same account. Do not create a new command; retrying may complete the pending action.",
              )}
            </p>
          )}
          {journal?.state === "uncertain" && (
            <details>
              <summary>
                {w("Xem lệnh chưa rõ kết quả", "Review unresolved command")}
              </summary>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                <code>{JSON.stringify(journal.command, null, 2)}</code>
              </pre>
            </details>
          )}
          {journal?.state === "uncertain" && (
            <button
              disabled={
                busy ||
                !preflight ||
                !manifest ||
                !role ||
                !access.active ||
                access.expiresAtMs <= Date.now()
              }
              onClick={() => void execute(true)}
            >
              {w(
                "Gửi lại đúng lệnh chưa rõ kết quả",
                "Resend exact unresolved command",
              )}
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}
