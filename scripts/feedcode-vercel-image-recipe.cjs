// Pure local image preparation. Never imports Vercel, obtains credentials or submits a build.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const base =
  "python:3.13-slim-bookworm@sha256:a1165e272e578941b84abc79e4ab38a0305cd12803a5c4247979ac7655f4d641";
// Linux/amd64 registry manifests read from the official library registry on 2026-10-14.
const nodeImage =
  "node:22.22.2-bookworm-slim@sha256:868499d55378719bffa87b0ed1f099591823c029b543043c09c2483468e93201";
const javaImage =
  "eclipse-temurin:17.0.18_8-jdk-jammy@sha256:e3974f13922cd530c157e71702a2ceb7bb2c77fde9bd7f75122a96740e001282";
const names = [
  "supervisor.py",
  "memory-group.py",
  "json-wrapper.py",
  "json-wrapper.mjs",
  "java/JsonCodec.java",
  "java/JsonBridge.java",
];
const assets = names.map((name) => {
  const bytes = fs.readFileSync(path.join(root, "functions/runner", name));
  return {
    name,
    sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
    base64: bytes.toString("base64"),
  };
});
const install =
  `import base64,pathlib; root=pathlib.Path('/opt/satscode'); assets=${JSON.stringify(assets)}; ` +
  "[(root/a['name']).parent.mkdir(parents=True,exist_ok=True) or (root/a['name']).write_bytes(base64.b64decode(a['base64'],validate=True)) for a in assets]";
const manifest =
  "import hashlib,json,pathlib; root=pathlib.Path('/opt/satscode'); sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest(); " +
  "runtimes={k:{'executable':p,'sha256':sha(p)} for k,p in [('python','/usr/local/bin/python3.13'),('javascript','/opt/node/bin/node'),('typescript','/opt/node/bin/node'),('java','/opt/java/bin/java')]}; " +
  "runtimes['java']['compilerSha256']=sha('/opt/java/bin/javac'); assets={str(p.relative_to(root)):sha(p) for p in root.rglob('*') if p.is_file()}; " +
  "(root/'runtime-manifest.json').write_text(json.dumps({'format':'feedcode-runtime-image-v1','runtimes':runtimes,'assets':assets},sort_keys=True))";
const shellPython = (source) =>
  `RUN /usr/local/bin/python3.13 -I -c 'import base64;exec(base64.b64decode("${Buffer.from(source).toString("base64")}"))'`;
const commands = [
  "RUN mkdir -p /opt/node/bin /opt/satscode/java /run/feedcode /work",
  `COPY --from=${nodeImage} /usr/local/bin/node /opt/node/bin/node`,
  `COPY --from=${nodeImage} /usr/lib/x86_64-linux-gnu/libstdc++.so.6* /usr/lib/x86_64-linux-gnu/`,
  `COPY --from=${nodeImage} /lib/x86_64-linux-gnu/libgcc_s.so.1 /lib/x86_64-linux-gnu/libgcc_s.so.1`,
  `COPY --from=${javaImage} /opt/java/openjdk /opt/java`,
  shellPython(install),
  "RUN /opt/java/bin/javac --release 17 -encoding UTF-8 -proc:none -d /opt/satscode/java /opt/satscode/java/JsonCodec.java /opt/satscode/java/JsonBridge.java",
  "RUN /opt/node/bin/node --version && /opt/java/bin/java -version && /usr/local/bin/python3.13 --version",
  'RUN printf "#!/bin/sh\\nexec /usr/local/bin/python3.13 -I /opt/satscode/supervisor.py\\n" > /opt/satscode/entrypoint && chmod 0555 /opt/satscode/entrypoint && chmod -R go-w /opt/satscode /opt/node /opt/java && chmod 0700 /run/feedcode && chmod 0755 /work',
  shellPython(manifest),
];
const recipe = {
  format: "feedcode-vercel-image-recipe-v1",
  status: "PREPARED_NOT_BUILT_NOT_QUALIFIED",
  platform: "linux/amd64",
  baseImage: base,
  importedImages: [nodeImage, javaImage],
  assets: assets.map(({ name, sha256 }) => ({ name, sha256 })),
  commands,
  entrypoint: ["/opt/satscode/entrypoint"],
  start: {cmd:"/usr/local/bin/python3.13",args:["-I","/opt/satscode/supervisor.py"],cwd:"/opt/satscode",sudo:true,stdin:true,detached:true},
  memoryEnforcement:{kind:"cgroup-v2-learner-group",bytes:536870912,swapBytes:0,oomGroup:true,delegationRequired:true,
    revision:assets.find(asset=>asset.name==="memory-group.py").sha256},
  gates: {vcrImageReady:"NOT_RUN",learnerMemoryEnforcement:"IMPLEMENTED_NOT_QUALIFIED",exactProviderQualification:"NOT_RUN"},
  paidBuilds: 0,
};
const out = path.join(root, ".ai-agent-kit/runtime/feedcode-vercel-image-v1");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  path.join(out, "recipe.json"),
  JSON.stringify(recipe, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(out, "Dockerfile"),
  `FROM ${base}\n${commands.join("\n")}\n`,
);
console.log(
  JSON.stringify({
    status: recipe.status,
    assets: recipe.assets.length,
    recipeSha256: crypto
      .createHash("sha256")
      .update(JSON.stringify(recipe))
      .digest("hex"),
    start: {cmd:"/usr/local/bin/python3.13",args:["-I","/opt/satscode/supervisor.py"],cwd:"/opt/satscode",sudo:true,stdin:true,detached:true},
  gates: {vcrImageReady:"NOT_RUN",exactProviderQualification:"NOT_RUN"},
  paidBuilds: 0,
  }),
);
