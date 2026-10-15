// Untrusted execution process, never the outcome verifier or private expected-value holder.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
if (process.platform !== 'linux' || process.getuid?.() !== 65534) {
  throw new Error('REMOTE_LEARNER_PROCESS_REQUIRED');
}
const data = JSON.parse(readFileSync(0, 'utf8'));
const submission = await import(pathToFileURL(process.argv[2]).href);
const output = JSON.stringify(await submission.solve(data));
if (typeof output !== 'string') throw new Error('NON_JSON_RESULT');
process.stdout.write(output);
