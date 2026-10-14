import { fileURLToPath } from "node:url";
import { runStdin } from "./bundle/hooks/pretool.mjs";
export { decide } from "./bundle/hooks/pretool.mjs";
if (process.argv[1] === fileURLToPath(import.meta.url)) await runStdin();
