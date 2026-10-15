const fail = (message) => {
  throw new Error(message);
};
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const short = (x, max) =>
  typeof x === "string" && x.trim().length > 0 && [...x].length <= max;
export const seed = [
  { id: "T01", title: "Máy in không chạy", owner: "mai", status: "open" },
  { id: "T02", title: "Quên mật khẩu", owner: "nam", status: "closed" },
];
export function createTicket(input) {
  if (!plain(input) || typeof input.title !== "string") fail("INVALID_TITLE");
  const title = input.title.trim();
  if (!title || [...title].length > 80) fail("INVALID_TITLE");
  if (!["mai", "nam"].includes(input.owner)) fail("INVALID_OWNER");
  if (!short(input.id, 40)) fail("INVALID_ID");
  return { id: input.id, title, owner: input.owner, status: "open" };
}
export function canReadTicket(actor, ticket) {
  if (!plain(actor) || !plain(ticket) || !short(actor.id, 40)) return false;
  if (actor.role === "admin") return true;
  return actor.role === "member" && actor.id === ticket.owner;
}
const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/ς/g, "σ");
export function findTickets(tickets, query) {
  if (typeof query !== "string") fail("INVALID_QUERY");
  const needle = fold(query.trim());
  return tickets.filter((ticket) => fold(ticket.title).includes(needle));
}
export function submitOnce(state, request) {
  if (!plain(request) || !short(request.requestId, 38)) fail("INVALID_REQUEST");
  // Keep generated ticket IDs within the same contract as createTicket.
  const id = `R:${request.requestId}`;
  if ([...id].length > 40) fail("INVALID_REQUEST");
  const ticket = createTicket({ ...request.input, id });
  const existing = state.receipts.find(
    (r) => r.requestId === request.requestId,
  );
  if (existing) {
    if (
      existing.ticket.title !== ticket.title ||
      existing.ticket.owner !== ticket.owner
    )
      fail("REQUEST_CONFLICT");
    return { state, ticket: existing.ticket, replayed: true };
  }
  return {
    state: {
      tickets: [...state.tickets, ticket],
      receipts: [...state.receipts, { requestId: request.requestId, ticket }],
    },
    ticket,
    replayed: false,
  };
}
export function summarizeEvents(events) {
  const result = {
    total: events.length,
    ok: 0,
    errors: 0,
    unknown: 0,
    errorRate: null,
  };
  for (const event of events) {
    if (event?.result === "ok") result.ok++;
    else if (event?.result === "error") result.errors++;
    else result.unknown++;
  }
  if (result.total > 0) result.errorRate = result.errors / result.total;
  return result;
}
export function runTool(name, args, tickets) {
  if (name !== "search_tickets") fail("UNKNOWN_TOOL");
  if (
    !plain(args) ||
    Object.keys(args).length !== 1 ||
    typeof args.query !== "string" ||
    [...args.query].length > 80
  )
    fail("INVALID_ARGUMENT");
  return findTickets(tickets, args.query).map(({ id, title, status }) => ({
    id,
    title,
    status,
  }));
}
