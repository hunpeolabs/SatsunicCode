import test from "node:test";
import assert from "node:assert/strict";
import { findTickets, seed } from "../model.mjs";

test("09: case/accent insensitive; whitespace around query", () => {
  assert.deepEqual(
    findTickets(seed, "  MAY IN  ").map((x) => x.id),
    ["T01"],
  );
  assert.deepEqual(
    findTickets(seed, "mật KHẨU").map((x) => x.id),
    ["T02"],
  );
});
test("09: đ matches d; decomposed accents match", () => {
  const rows = [{ id: "T04", title: "Đổi đèn", owner: "mai", status: "open" }];
  assert.equal(findTickets(rows, "doi den").length, 1);
  assert.equal(findTickets(seed, "Máy".normalize("NFD")).length, 1);
  // Contextual lowercasing must not lose an exact sigma substring match.
  const greek = [{ id: "T05", title: "ΟΣ", owner: "mai", status: "open" }];
  assert.deepEqual(findTickets(greek, "Σ"), greek);
  assert.deepEqual(findTickets(greek, "σ"), greek);
});
test("09: blank returns all, absent returns none; preserve input and order", () => {
  const before = JSON.stringify(seed);
  assert.deepEqual(findTickets(seed, ""), seed);
  assert.deepEqual(findTickets(seed, "không có phiếu này"), []);
  assert.equal(JSON.stringify(seed), before);
  assert.throws(() => findTickets(seed, null), /INVALID_QUERY/);
});
