#!/usr/bin/env node
'use strict';
// Offline only. No apply option, cloud credentials, SDK or provider operation.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');

async function main(args) {
  if (args.length !== 6 || args[0] !== '--input' || args[2] !== '--input-sha256' || args[4] !== '--implementation-revision' ||
      !/^[a-f0-9]{64}$/.test(args[3]) || !/^[a-f0-9]{64}$/.test(args[5])) throw Error('INVALID_ARGUMENTS');
  const inputPath = path.resolve(args[1]);
  // Refuse links, including any parent component. Open once; validate/read that same descriptor.
  if (fs.realpathSync(inputPath) !== inputPath) throw Error('PRIVATE_REGULAR_INPUT_REQUIRED');
  const fd = fs.openSync(inputPath, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  let input;
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.uid !== process.getuid() || (stat.mode & 0o077) !== 0 || stat.size > 67108864 || stat.size === 0)
      throw Error('PRIVATE_REGULAR_INPUT_REQUIRED');
    // Bounded read even if another process grows the file after fstat.
    const buffer = Buffer.alloc(stat.size + 1);
    let count = 0;
    while (count < buffer.length) {
      const read = fs.readSync(fd, buffer, count, buffer.length - count, null);
      if (!read) break;
      count += read;
    }
    if (count !== stat.size) throw Error('INPUT_CHANGED');
    const bytes = buffer.subarray(0, count);
    input = bytes.toString('utf8');
    if (!Buffer.from(input, 'utf8').equals(bytes) || createHash('sha256').update(bytes).digest('hex') !== args[3])
      throw Error('INPUT_PIN_MISMATCH');
  } finally { fs.closeSync(fd); }
  const root = path.resolve(__dirname, '..');
  const fileHash = filename => createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
  const provenanceFiles = [__filename, path.join(root, 'scripts/lib/feedcode-runtime-activation.ts'), path.join(root, 'package-lock.json')];
  const beforeHashes = provenanceFiles.map(fileHash);
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(require('node:os').tmpdir()), 'feedcode-runtime-activation-'));
  fs.chmodSync(directory, 0o700);
  let complete = false;
  try {
    const compiled = path.join(directory, 'compile'); fs.mkdirSync(compiled, { mode: 0o700 });
    const { build } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')).href);
    await build({ root, configFile: false, logLevel: 'silent', build: {
      outDir: compiled, emptyOutDir: false, minify: false, target: 'node22',
      lib: { entry: path.join(root, 'scripts/lib/feedcode-runtime-activation.ts'), formats: ['cjs'], fileName: () => 'builder.cjs' },
      rolldownOptions: { external: id => !id.startsWith('.') && !id.startsWith('/') },
    } });
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(compiled, 'node_modules'));
    const bundlePath = path.join(compiled, 'builder.cjs');
    const bundleSha256 = fileHash(bundlePath);
    const { buildRuntimeActivation } = require(bundlePath);
    const result = await buildRuntimeActivation(input, { inputSha256: args[3], implementationRevision: args[5], nowMs: Date.now() });
    if (provenanceFiles.some((filename, i) => fileHash(filename) !== beforeHashes[i]) || fileHash(bundlePath) !== bundleSha256)
      throw Error('VALIDATOR_SOURCE_CHANGED');
    result.validationProvenance = { kind: 'LOCAL_BUNDLE_NOT_DEPLOYED_SOURCE', bundleSha256,
      cliSha256: beforeHashes[0], builderSourceSha256: beforeHashes[1], packageLockSha256: beforeHashes[2],
      installedDependencies: 'NOT_INDEPENDENTLY_VERIFIED' };
    const bytes = JSON.stringify(result) + '\n', output = path.join(directory, 'activation.private.json');
    fs.writeFileSync(output, bytes, { flag: 'wx', mode: 0o600 });
    fs.rmSync(compiled, { recursive: true });
    complete = true;
    process.stdout.write(JSON.stringify({ status: result.status, counts: result.counts, output,
      packageSha256: createHash('sha256').update(bytes).digest('hex'), runtimeRevision: result.runtimeRevision }) + '\n');
  } finally { if (!complete) fs.rmSync(directory, { recursive: true, force: true }); }
}

if (require.main === module) main(process.argv.slice(2)).catch(() => {
  // Parser diagnostics can contain hidden fixtures. Never echo input or raw exceptions.
  process.stderr.write('ACTIVATION_PREPARATION_REJECTED: check private input, reviewed pins and required evidence. No cloud operation performed.\n');
  process.exitCode = 1;
});
