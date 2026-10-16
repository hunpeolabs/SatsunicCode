#!/usr/bin/env node
'use strict';
// Default is inspect-only. Apply is exclusively an authorized CI operator action.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..'), sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const HASH = /^[a-f0-9]{64}$/;
function privateRead(filename, limit) {
  const file = path.resolve(filename);
  if (fs.realpathSync(file) !== file) throw Error('PRIVATE_INPUT_REQUIRED');
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.uid !== process.getuid() || (stat.mode & 0o077) || stat.size <= 0 || stat.size > limit) throw Error('PRIVATE_INPUT_REQUIRED');
    const buffer = Buffer.alloc(stat.size + 1); let length = 0;
    while (length < buffer.length) { const n = fs.readSync(fd, buffer, length, buffer.length - length, null); if (!n) break; length += n; }
    if (length !== stat.size) throw Error('INPUT_CHANGED');
    const bytes = buffer.subarray(0, length), utf8 = bytes.toString('utf8');
    if (!Buffer.from(utf8).equals(bytes)) throw Error('INVALID_UTF8');
    return utf8;
  } finally { fs.closeSync(fd); }
}
async function main(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (['--apply', '--reconcile'].includes(key)) { if (options[key]) throw Error('DUPLICATE_ARGUMENT'); options[key] = true; }
    else if (['--input', '--input-sha256', '--index-sha256', '--review-sha256', '--validator-seal', '--validator-seal-sha256', '--compiled-root', '--publication-digest', '--package', '--package-sha256'].includes(key) && args[i + 1] && !options[key]) options[key] = args[++i];
    else throw Error('INVALID_ARGUMENT');
  }
  if (process.versions.node.split('.')[0] !== '22' || (options['--apply'] && options['--reconcile'])) throw Error('INVALID_CONTEXT');
  const reconcile = options['--reconcile'];
  const required = reconcile ? ['--package', '--package-sha256', '--validator-seal', '--validator-seal-sha256'] :
    ['--input', '--input-sha256', '--index-sha256', '--review-sha256', '--validator-seal', '--validator-seal-sha256', '--compiled-root'];
  if (options['--apply']) required.push('--publication-digest');
  if (required.some(k => !options[k]) || Object.keys(options).some(k => !required.includes(k) && k !== '--apply' && k !== '--reconcile')) throw Error('INVALID_ARGUMENT');
  for (const [key, value] of Object.entries(options)) if ((key.endsWith('sha256') || key === '--publication-digest') && !HASH.test(value)) throw Error('INVALID_PIN');
  if ((options['--apply'] || reconcile) && (process.env.FIRESTORE_EMULATOR_HOST || process.env.FUNCTIONS_EMULATOR)) throw Error('INVALID_CLOUD_CONTEXT');
  const sealBytes = privateRead(options['--validator-seal'], 2097152);
  if (sha(sealBytes) !== options['--validator-seal-sha256']) throw Error('VALIDATOR_PIN_MISMATCH');
  const seal = JSON.parse(sealBytes);
  if (seal.format !== 'feedcode-qualification-validator-seal-v1' || !seal.files || Object.keys(seal.files).length < 20 || Object.keys(seal.files).length > 8192) throw Error('INVALID_VALIDATOR_SEAL');
  for (const name of ['scripts/feedcode-qualification-publish.cjs', 'scripts/lib/feedcode-qualification-evidence.ts', 'package-lock.json']) if (!seal.files[name]) throw Error('INCOMPLETE_VALIDATOR_SEAL');
  const verify = () => {
    for (const [relative, expected] of Object.entries(seal.files)) {
      if (!/^(?:package-lock\.json|(?:functions|packages|scripts|tests|content)\/[-a-zA-Z0-9_./]+\.(?:ts|json|cjs|mjs))$/.test(relative) || relative.split('/').some(p => p === '..' || p.startsWith('.')) || !HASH.test(expected)) throw Error('INVALID_SOURCE_PATH');
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep) || fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile() || sha(fs.readFileSync(file)) !== expected) throw Error('VALIDATOR_SOURCE_CHANGED');
    }
  };
  verify();
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(require('node:os').tmpdir()), 'feedcode-qualification-publication-')); fs.chmodSync(directory, 0o700);
  const compiled = path.join(directory, 'compile'); fs.mkdirSync(compiled, {mode: 0o700});
  let app, retained = false;
  try {
    const inputs = new Set(), { build } = await import('vite');
    await build({root, configFile: false, logLevel: 'silent', plugins: [{name: 'publication-source-seal', enforce: 'pre', load(id) {
      const file = id.split('?')[0];
      if (file.startsWith(root + path.sep) && !file.includes('/node_modules/') && fs.existsSync(file) && fs.statSync(file).isFile()) inputs.add(path.relative(root, file));
      return null;
    }}], build: {outDir: compiled, emptyOutDir: false, minify: false, target: 'node22',
      lib: {entry: path.join(root, 'scripts/lib/feedcode-qualification-evidence.ts'), formats: ['cjs'], fileName: () => 'publisher.cjs'},
      rolldownOptions: {external: id => !id.startsWith('.') && !id.startsWith('/')}}});
    for (const file of inputs) if (!seal.files[file]) throw Error('UNSEALED_VALIDATOR_INPUT'); verify();
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(compiled, 'node_modules'));
    const bundle = path.join(compiled, 'publisher.cjs'), bundleHash = sha(fs.readFileSync(bundle)), api = require(bundle);
    const verifyBundle = () => { verify(); if (sha(fs.readFileSync(bundle)) !== bundleHash) throw Error('VALIDATOR_BUNDLE_CHANGED'); };
    let plan, output;
    if (reconcile) {
      const bytes = privateRead(options['--package'], 8388608);
      if (sha(bytes) !== options['--package-sha256']) throw Error('PACKAGE_PIN_MISMATCH');
      plan = JSON.parse(bytes);
    } else {
      const bytes = privateRead(options['--input'], 67108864);
      plan = await api.prepareQualificationPublication(bytes, {inputSha256: options['--input-sha256'], indexSha256: options['--index-sha256'],
        independentReviewSha256: options['--review-sha256'], validatorSealSha256: options['--validator-seal-sha256'], nowMs: Date.now()});
      api.verifyDsaRuntimeSourceFiles(path.resolve(options['--compiled-root']), plan.implementationRevision); verifyBundle();
      output = path.join(directory, 'publication.private.json'); const bytesOut = JSON.stringify(plan) + '\n';
      fs.writeFileSync(output, bytesOut, {flag: 'wx', mode: 0o600}); retained = true;
      // Retain this exact package before any cloud write for uncertain-outcome reconciliation.
      process.stdout.write(JSON.stringify({status: plan.status, output, packageSha256: sha(bytesOut), publicationDigest: plan.publicationDigest, count: 6, runtimeActivated: false}) + '\n');
    }
    if (!options['--apply'] && !reconcile) return;
    verifyBundle();
    if (options['--apply'] && options['--publication-digest'] !== plan.publicationDigest) throw Error('APPLY_DIGEST_MISMATCH');
    const admin = require('firebase-admin/app'); app = admin.initializeApp({projectId: 'satsuniccode'}, 'qualification-publication-' + crypto.randomUUID());
    const db = require('firebase-admin/firestore').getFirestore(app);
    const snapshot = d => d.exists ? {value: d.data(), version: `${d.updateTime.seconds}:${d.updateTime.nanoseconds}`} : undefined;
    const store = {get: async p => snapshot(await db.doc(p).get()), runTransaction: work => db.runTransaction(async tx => work({
      get: async p => snapshot(await tx.get(db.doc(p))), create: (p, value) => tx.create(db.doc(p), value)}))};
    const result = reconcile ? await api.reconcileQualificationPublication(plan.documents, store) : await api.publishQualificationPublication(plan, store, {
      expectedPublicationDigest: options['--publication-digest'], now: Date.now,
      verifyCompiledSource: () => {verifyBundle(); api.verifyDsaRuntimeSourceFiles(path.resolve(options['--compiled-root']), plan.implementationRevision);}});
    process.stdout.write(JSON.stringify(result) + '\n');
  } finally {
    try { if (app) await require('firebase-admin/app').deleteApp(app); } finally {
      fs.rmSync(compiled, {recursive: true, force: true});
      if (!retained) fs.rmSync(directory, {recursive: true, force: true});
    }
  }
}
if (require.main === module) main(process.argv.slice(2)).catch(() => {
  process.stderr.write('QUALIFICATION_PUBLICATION_REJECTED_OR_UNCONFIRMED: retain the private package and reconcile exact IDs before retrying any apply. Private input/error details withheld.\n'); process.exitCode = 1;
});
