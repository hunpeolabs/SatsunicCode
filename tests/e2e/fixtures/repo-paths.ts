import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

// Browser evaluate callbacks receive this value explicitly; no machine alias.
export const repoDirectory = fileURLToPath(
  new URL("../../../", import.meta.url),
);
export const repoViteRoot = `/@fs${encodeURI(resolve(repoDirectory).replaceAll("\\", "/"))}`;
export const webBuildDirectory = resolve(repoDirectory, "apps/web/dist");
