const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const GENERAL_LANES = ['general', 'general-learning', 'general-account', 'general-builder', 'general-workspace', 'general-studio', 'general-studio-identity'];
function snapshotGeneralRuntime(repo, allocation, config) {
  if (!Array.isArray(config.functions) || config.functions.length !== 1 || config.functions[0].source !== 'functions')
    throw Error('GENERAL_FUNCTION_SOURCE_CONTRACT_CHANGED');
  const files = {};
  function copy(relative) {
    const source = path.join(repo, relative), info = fs.lstatSync(source);
    if (info.isSymbolicLink()) throw Error('GENERAL_SOURCE_SYMLINK_DENIED');
    if (info.isDirectory()) {
      for (const name of fs.readdirSync(source).sort()) copy(path.posix.join(relative, name));
    } else {
      if (!info.isFile() || !/\.(js|json|rules)$/.test(relative)) throw Error('GENERAL_SOURCE_FILE_DENIED');
      const bytes = fs.readFileSync(source), destination = path.join(allocation, relative);
      fs.mkdirSync(path.dirname(destination), {recursive:true});
      fs.writeFileSync(destination, bytes, {flag:'wx'}); files[relative] = sha(bytes);
    }
  }
  for (const relative of ['functions/lib', 'functions/package.json', 'functions/package-lock.json',
    'firestore.rules', 'firestore.indexes.json', 'database.rules.json', 'storage.rules']) copy(relative);
  if (!files['functions/lib/functions/src/index.js']) throw Error('GENERAL_FUNCTION_ENTRY_MISSING');
  // Dependencies are the CI-installed lockfile set; never copy env/secret files.
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(allocation, 'functions/node_modules'), 'dir');
  const proof = {format:'feedcode-general-emulator-snapshot-v1', files};
  fs.writeFileSync(path.join(allocation, 'general-runtime-proof.json'), JSON.stringify(proof));
  return proof;
}
function verifyGeneralRuntime(allocation, proof) {
  if (proof?.format !== 'feedcode-general-emulator-snapshot-v1' || !proof.files ||
      !proof.files['functions/lib/functions/src/index.js']) throw Error('GENERAL_RUNTIME_PROOF_INVALID');
  for (const [relative, expected] of Object.entries(proof.files)) {
    if (!/^(?:functions\/lib\/[-a-zA-Z0-9_./]+\.(?:js|json)|functions\/package(?:-lock)?\.json|firestore\.rules|firestore\.indexes\.json|database\.rules\.json|storage\.rules)$/.test(relative) ||
        relative.split('/').includes('..') || !/^[a-f0-9]{64}$/.test(expected)) throw Error('GENERAL_RUNTIME_PROOF_INVALID');
    const file = path.join(allocation, relative);
    if (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink() || sha(fs.readFileSync(file)) !== expected)
      throw Error('GENERAL_RUNTIME_SOURCE_CHANGED');
  }
  const actual = [];
  function walk(directory) {
    for (const entry of fs.readdirSync(path.join(allocation,directory), {withFileTypes:true})) {
      const relative = path.posix.join(directory,entry.name);
      if(entry.isDirectory()) walk(relative); else if(entry.isFile()) actual.push(relative); else throw Error('GENERAL_RUNTIME_SOURCE_CHANGED');
    }
  }
  walk('functions/lib');
  if (JSON.stringify(actual.sort()) !== JSON.stringify(Object.keys(proof.files).filter(p=>p.startsWith('functions/lib/')).sort()))
    throw Error('GENERAL_RUNTIME_SOURCE_CHANGED');
}
module.exports = {GENERAL_LANES, snapshotGeneralRuntime, verifyGeneralRuntime};
