/** Client action hint only; never grants authentication or execution authority. */
export class DsaSessionRequired extends Error {
  constructor() {
    super("DSA_SESSION_REQUIRED");
  }
}
/** Minted only by the local owner check before invoking the callable transport. */
export class DsaRequestNotSent extends DsaSessionRequired {}
