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
  return { ...input, status: "open" };
}

// Stage 08: anonymous/unknown role denies; owner and admin allow.
// Teaching policy only. A browser check is NOT server authorization.
export function canReadTicket(actor, ticket) {
  return true;
}

// Stage 09: case/accent insensitive substring search. đ and d match.
// Blank search returns all. Preserve seed order and input objects.
export function findTickets(tickets, query) {
  return tickets.filter((ticket) => ticket.title.includes(query));
}

// Stage 10: state is {tickets:[],receipts:[]}; request is {requestId,input}.
// Same ID + same canonical input replays the existing ticket; changed input
// with the same ID throws REQUEST_CONFLICT. Do not mutate state/request.
// requestId is a nonempty string <=38 code points. Generated ID is 'R:'+requestId.
// Return {state,ticket,replayed}. Memory-only model, not distributed locking.
export function submitOnce(state, request) {
  const ticket = createTicket({
    ...request.input,
    id: `R:${request.requestId}`,
  });
  return {
    state: { tickets: [...state.tickets, ticket], receipts: [] },
    ticket,
    replayed: false,
  };
}

// Stage 12: among all supplied events, count ok/error/unknown.
// An empty sample has errorRate:null, not zero. errorRate=errors/total.
// Never include title/email/other payload fields in the summary.
export function summarizeEvents(events) {
  return {
    total: events.length,
    ok: events.length,
    errors: 0,
    unknown: 0,
    errorRate: 0,
  };
}

// Stage 13: only search_tickets with args {query:string <=80 code points}.
// Reuse findTickets. Return only id/title/status; reject extra argument keys.
// Unknown tool throws UNKNOWN_TOOL, bad args throws INVALID_ARGUMENT.
// No filesystem, shell, model or network calls belong in this function.
export function runTool(name, args, tickets) {
  return tickets;
}
