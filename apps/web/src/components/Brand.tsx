import { brand } from "../brand";

/** A stable outlined wordmark; the surrounding link supplies the destination. */
export default function Brand() {
  return (
    <>
      <img
        className="feedcode-logo feedcode-logo-light"
        src={`${brand.assets}/feedcode-lockup-light.svg`}
        width="140"
        height="30"
        alt=""
        aria-hidden="true"
      />
      <img
        className="feedcode-logo feedcode-logo-dark"
        src={`${brand.assets}/feedcode-lockup-dark.svg`}
        width="140"
        height="30"
        alt=""
        aria-hidden="true"
      />
      <span className="feedcode-sr-only">{brand.name}</span>
    </>
  );
}
