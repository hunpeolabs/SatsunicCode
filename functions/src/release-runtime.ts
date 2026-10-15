import { setGlobalOptions } from "firebase-functions/v2";

/** Production runtime metadata only; emulator admission and behavior stay local. */
export function configureReleaseRuntime(local: boolean) {
  if (!local)
    setGlobalOptions({
      serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com",
      minInstances: 0,
      maxInstances: 2,
      concurrency: 2,
    });
}
