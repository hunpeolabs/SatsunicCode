# Draft — not sent: custom-image Sandbox START returns HTTP400

Destination: Vercel Support for team hunpeolabs, project feedcode-dsa. Purpose: identify the static server rejection and required custom-image command prerequisites before another paid attempt. No credential, learner code, production data or error response body is included.

Our pinned @vercel/sandbox3.8.0 creates the exact linux/amd64 image successfully, then the first runCommand returns HTTP400 without a command acknowledgment; the subsequent command listing was empty. Stop is acknowledged; independent resume=false readback shows stopped. We have stopped paid retries pending diagnosis.

Latest observed case:

- Team: team_dtLGNjdUdVHnPLE22vOJlugW; project: prj_4AsB83CJcDdimYUe6aqieEoOWoIt.
- Sandbox: dsa-3f2cb2ef19f54134d137605e26848ea2af313854d1ba7a2cd7fa788ff0d.
- Session: sbx_m8vpWpccEtEts47LDhzPYTQsLGFX.
- CreatedAt1792023626963, startedAt1792023627230, stoppedAt1792023636947 (Unix milliseconds).
- Region sin1;1vCPU;2048MB;60000ms;nonpersistent;deny-all egress.
- Image: vcr.vercel.com/hunpeolabs/feedcode-dsa/feedcode-json@sha256:7e98e6cae604d043340c83bf13fa3a5f400e458a44952b7341fe110e03a0e402.
- First command: /usr/local/bin/python3.13; cwd /opt/satscode; env {}; sudo true; attachStdin true. SDK detached mode is selected; it is not a REST command-body field. Arguments invoke a trusted owned launcher; no learner input is delivered before command acknowledgement.
- Response: HTTP400. Sanitized provider code hash aea61653030f6800a185e160114067ccba8dd590f5c62d5fd952ef1ec485c882 = SHA256 of UTF-8 "feedcode-provider-error-code-v1", LF, then the provider error.code string. Raw code/message were discarded; fixed pattern classification remains UNCLASSIFIED. This hash is an equality aid, not a cause assertion.
- Subsequent read-only command listing returned an empty commands array. Dashboard Activity also shows only VM lifecycle events; Reveal all commands adds no command/error row.

Please identify the static rejection code/category for this session and time. Is this request rejected due to a command parameter, execution-user resolution, cwd, or a missing executable? For arbitrary custom OCI images, does sudo:true require an installed sudo executable and a particular default service user/sudoers configuration? Which exact user selection applies to this custom image?

Our image's Python binary and supervisor file exist; local immutable-image inspection found neither /usr/bin/sudo nor /bin/sudo and no ubuntu account. This is a hypothesis only; we have not changed users, disabled sudo, rebuilt the image or relaxed isolation. Please confirm the specific server-side failure before we select a fix.

No restart, resume, execution, configuration change, credential creation or billing settlement is requested. Please provide diagnosis only.
