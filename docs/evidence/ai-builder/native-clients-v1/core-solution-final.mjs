// Deliberately incomplete learning starter. Synthetic data, memory only.
// Follow stages 07–10, 12–13. Do not change tests to hide a failure.
export const seed = [
  { id: "T01", title: "Máy in không chạy", owner: "mai", status: "open" },
  { id: "T02", title: "Quên mật khẩu", owner: "nam", status: "closed" },
];

// Stage 07: trim a string title; reject blank or >80 Unicode code points.
// owner must be mai/nam. id must be a nonempty string <=40 characters.
// Return {id,title,owner,status:'open'} without mutating the input.
export function createTicket(input) {
  if (typeof input?.title !== "string") throw new Error("INVALID_TITLE");
  const title = input.title.trim();
  if (!title || [...title].length > 80) throw new Error("INVALID_TITLE");
  if (input.owner !== "mai" && input.owner !== "nam")
    throw new Error("INVALID_OWNER");
  if (typeof input.id !== "string" || !input.id.trim() || [...input.id].length > 40)
    throw new Error("INVALID_ID");
  return { id: input.id, title, owner: input.owner, status: "open" };
}

// Stage 08: anonymous/unknown role denies; owner and admin allow.
// Teaching policy only. A browser check is NOT server authorization.
export function canReadTicket(actor, ticket) {
  if (!actor || typeof actor.id !== "string" || !actor.id.trim() || !ticket)
    return false;
  return actor.role === "admin" ||
    (actor.role === "member" && actor.id === ticket.owner);
}

// Stage 09: case/accent insensitive substring search. đ and d match.
// Blank search returns all. Preserve seed order and input objects.
export function findTickets(tickets, query) {
  if (typeof query !== "string") throw new Error("INVALID_QUERY");
  if (!Array.isArray(tickets)) throw new Error("INVALID_TICKETS");
  const normalize = (text) => text.normalize("NFD")
    .replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d")
    .replace(/ς/g, "σ");
  const needle = normalize(query.trim());
  return tickets.filter((ticket) => {
    if (typeof ticket?.title !== "string") throw new Error("INVALID_TICKETS");
    return normalize(ticket.title).includes(needle);
  });
}

// Stage 10: state is {tickets:[],receipts:[]}; request is {requestId,input}.
// Same ID + same canonical input replays the existing ticket; changed input
// with the same ID throws REQUEST_CONFLICT. Do not mutate state/request.
// requestId is a nonempty string <=38 code points. Generated ID is 'R:'+requestId.
// Return {state,ticket,replayed}. Memory-only model, not distributed locking.
export function submitOnce(state, request) {
  if (typeof request?.requestId !== "string" || !request.requestId.trim() ||
      [...request.requestId].length > 38)
    throw new Error("INVALID_REQUEST");
  if (!Array.isArray(state?.tickets) || !Array.isArray(state?.receipts))
    throw new Error("INVALID_STATE");
  const ticket = createTicket({
    ...request.input,
    id: `R:${request.requestId}`,
  });
  const canonical = JSON.stringify([ticket.title, ticket.owner]);
  const receipt = state.receipts.find((entry) => entry.requestId === request.requestId);
  if (receipt) {
    if (receipt.canonical !== canonical) throw new Error("REQUEST_CONFLICT");
    const existing = state.tickets.find((entry) => entry.id === ticket.id);
    if (!existing) throw new Error("INVALID_STATE");
    return { state, ticket: existing, replayed: true };
  }
  if (state.tickets.some((entry) => entry.id === ticket.id))
    throw new Error("REQUEST_CONFLICT");
  return {
    state: {
      tickets: [...state.tickets, ticket],
      receipts: [...state.receipts, { requestId: request.requestId, canonical }],
    },
    ticket,
    replayed: false,
  };
}

// Stage 12: among all supplied events, count ok/error/unknown.
// An empty sample has errorRate:null, not zero. errorRate=errors/total.
// Never include title/email/other payload fields in the summary.
export function summarizeEvents(events) {
  if (!Array.isArray(events)) throw new Error("INVALID_EVENTS");
  let ok = 0, errors = 0, unknown = 0;
  for (const event of events) {
    if (event?.result === "ok") ok++;
    else if (event?.result === "error") errors++;
    else unknown++;
  }
  return {
    total: events.length,
    ok,
    errors,
    unknown,
    errorRate: events.length ? errors / events.length : null,
  };
}

// Stage 13: only search_tickets with args {query:string <=80 code points}.
// Reuse findTickets. Return only id/title/status; reject extra argument keys.
// Unknown tool throws UNKNOWN_TOOL, bad args throws INVALID_ARGUMENT.
// No filesystem, shell, model or network calls belong in this function.
export function runTool(name, args, tickets) {
  if (name !== "search_tickets") throw new Error("UNKNOWN_TOOL");
  if (!args || typeof args !== "object" || Array.isArray(args) ||
      Reflect.ownKeys(args).length !== 1 ||
      !Object.hasOwn(args, "query") || typeof args.query !== "string" ||
      [...args.query].length > 80)
    throw new Error("INVALID_ARGUMENT");
  return findTickets(tickets, args.query).map(({ id, title, status }) =>
    ({ id, title, status }));
}
