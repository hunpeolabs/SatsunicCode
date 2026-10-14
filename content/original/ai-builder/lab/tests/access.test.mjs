import test from "node:test";
import assert from "node:assert/strict";
import { canReadTicket, seed } from "../model.mjs";

test("08: owner can read; another member cannot", () => {
  assert.equal(canReadTicket({ id: "mai", role: "member" }, seed[0]), true);
  assert.equal(canReadTicket({ id: "nam", role: "member" }, seed[0]), false);
});
test("08: named admin can read either fixture", () => {
  assert.equal(
    canReadTicket({ id: "admin-demo", role: "admin" }, seed[1]),
    true,
  );
});
test("08: anonymous, missing id, unknown role and missing ticket deny", () => {
  for (const actor of [
    null,
    {},
    { role: "admin" },
    { id: "mai", role: "guest" },
    { id: "", role: "admin" },
  ])
    assert.equal(canReadTicket(actor, seed[0]), false);
  assert.equal(canReadTicket({ id: "mai", role: "member" }, null), false);
});
