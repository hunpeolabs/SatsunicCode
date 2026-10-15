import { workerData, parentPort } from "node:worker_threads";
import { openStore } from "../store.mjs";
const flag = new Int32Array(workerData.shared);
while (Atomics.load(flag, 0) === 0) Atomics.wait(flag, 0, 0);
const db = openStore(workerData.path);
try {
  const r = db.submit("mai", "racing", { title: "Concurrent" });
  parentPort.postMessage({ id: r.ticket.id, replayed: r.replayed });
} finally {
  db.close();
}
