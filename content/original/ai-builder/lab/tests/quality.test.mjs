import test from "node:test";
import assert from "node:assert/strict";
import { submitOnce } from "../model.mjs";
const empty = () => ({ tickets: [], receipts: [] });
const req = (requestId = "click-1", title = "Máy in") => ({
  requestId,
  input: { title, owner: "mai" },
});

test("10: repeated canonical input produces one ticket and replays result", () => {
  const first = submitOnce(empty(), req());
  const second = submitOnce(first.state, req("click-1", "  Máy in  "));
  assert.equal(first.replayed, false);
  assert.equal(second.replayed, true);
  assert.equal(second.state.tickets.length, 1);
  assert.deepEqual(second.ticket, first.ticket);
});
test("10: same request ID with changed content is a conflict", () => {
  const first = submitOnce(empty(), req());
  assert.throws(
    () => submitOnce(first.state, req("click-1", "Bàn phím")),
    /REQUEST_CONFLICT/,
  );
  assert.equal(first.state.tickets.length, 1);
});
test("10: different requests remain different; input state is not mutated", () => {
  const initial = empty(),
    before = JSON.stringify(initial);
  const first = submitOnce(initial, req());
  assert.equal(submitOnce(first.state, req("click-2")).state.tickets.length, 2);
  assert.equal(JSON.stringify(initial), before);
});
test("10: invalid request ID or invalid payload cannot create a receipt", () => {
  for (const requestId of ["", null, "x".repeat(39)])
    assert.throws(() => submitOnce(empty(), req(requestId)), /INVALID_REQUEST/);
  assert.throws(
    () => submitOnce(empty(), req("click-1", "  ")),
    /INVALID_TITLE/,
  );
});
