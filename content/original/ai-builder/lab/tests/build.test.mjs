import test from "node:test";
import assert from "node:assert/strict";
import { createTicket } from "../model.mjs";

test("07: trim title; new tickets start open", () => {
  const input = Object.freeze({
    id: "T03",
    title: "  Cần bàn phím  ",
    owner: "mai",
    status: "closed",
  });
  assert.deepEqual(createTicket(input), {
    id: "T03",
    title: "Cần bàn phím",
    owner: "mai",
    status: "open",
  });
});
test("07: reject blank, wrong type, >80 characters", () => {
  for (const title of ["", "   ", null, 42, "x".repeat(81)])
    assert.throws(
      () => createTicket({ id: "T03", title, owner: "mai" }),
      /INVALID_TITLE/,
    );
  assert.equal(
    createTicket({ id: "T03", title: "😀".repeat(80), owner: "mai" }).title,
    "😀".repeat(80),
  );
});
test("07: reject unsupported owner and invalid id", () => {
  assert.throws(
    () => createTicket({ id: "T03", title: "Máy in", owner: "guest" }),
    /INVALID_OWNER/,
  );
  for (const id of ["", null, "x".repeat(41)])
    assert.throws(
      () => createTicket({ id, title: "Máy in", owner: "mai" }),
      /INVALID_ID/,
    );
});
test("07: do not copy extra/private fields into the ticket", () => {
  assert.deepEqual(
    Object.keys(
      createTicket({
        id: "T03",
        title: "Máy in",
        owner: "mai",
        email: "synthetic@example.invalid",
      }),
    ).sort(),
    ["id", "owner", "status", "title"],
  );
});
