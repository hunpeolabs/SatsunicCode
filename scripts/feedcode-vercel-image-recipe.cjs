// Pure local image preparation. Never imports Vercel, obtains credentials or submits a build.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const resourceArgs=process.argv.slice(2);
if(resourceArgs.length>1||resourceArgs.some(arg=>!['--whole-vm-4gb','--whole-vm-8gb'].includes(arg)))throw Error('INVALID_RECIPE_ARGUMENT');
const performanceVm=resourceArgs.includes('--whole-vm-8gb'),wholeVm=resourceArgs.length===1,
  version=performanceVm?'v3':wholeVm?'v2':'v1';
const resourcePolicy={kind:"whole-vm-v1",vcpus:performanceVm?4:2,providerMemoryMb:performanceVm?8192:4096,learnerDedicatedMemoryBytes:null,memoryVerdictAvailable:false};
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
  ...(wholeVm ? ["whole-vm-memory.py"] : []),
  "json-wrapper.py",
  "json-wrapper.mjs",
  "native/parse-source.mjs",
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
const install = (asset) =>
  `import base64,pathlib; root=pathlib.Path('/opt/satscode'); assets=${JSON.stringify([asset])}; ` +
  "[(root/a['name']).parent.mkdir(parents=True,exist_ok=True) or (root/a['name']).write_bytes(base64.b64decode(a['base64'],validate=True)) for a in assets]";
const policyManifest = wholeVm ? `, **json.loads('${JSON.stringify({resourcePolicy})}')` : "";
const manifest =
  "import hashlib,json,pathlib; root=pathlib.Path('/opt/satscode'); sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest(); " +
  "runtimes={k:{'executable':p,'sha256':sha(p)} for k,p in [('python','/usr/local/bin/python3.13'),('javascript','/opt/node/bin/node'),('typescript','/opt/node/bin/node'),('java','/opt/java/bin/java')]}; " +
  "runtimes['java']['compilerSha256']=sha('/opt/java/bin/javac'); assets={str(p.relative_to(root)):sha(p) for p in root.rglob('*') if p.is_file()}; " +
  "(root/'runtime-manifest.json').write_text(json.dumps({'format':'feedcode-runtime-image-v1','runtimes':runtimes,'assets':assets" + policyManifest + "},sort_keys=True))";
const shellPython = (source) =>
  `RUN /usr/local/bin/python3.13 -I -c 'import base64;exec(base64.b64decode("${Buffer.from(source).toString("base64")}"))'`;
const configInstructions=wholeVm?["USER ubuntu","WORKDIR /opt/satscode","ENV HOME=/vercel","ENV SHELL=/bin/bash"]:[];
const commands = [
  ...(wholeVm ? [
    "RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources && apt-get update && apt-get install -y --no-install-recommends sudo=1.9.13p3-1+deb12u4 && rm -rf /var/lib/apt/lists/*",
    "RUN useradd --uid 1000 --create-home --home-dir /vercel --shell /bin/bash ubuntu && printf '%s\\n' 'Defaults always_set_home' 'Defaults !env_reset' 'Defaults !fqdn' 'Defaults timestamp_timeout=0' 'ubuntu ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/sandbox && chmod 0440 /etc/sudoers.d/sandbox && visudo -cf /etc/sudoers"
  ] : []),
  "RUN mkdir -p /opt/node/bin /opt/satscode/java /run/feedcode /work",
  `COPY --from=${nodeImage} /usr/local/bin/node /opt/node/bin/node`,
  `COPY --from=${nodeImage} /usr/lib/x86_64-linux-gnu/libstdc++.so.6* /usr/lib/x86_64-linux-gnu/`,
  `COPY --from=${nodeImage} /lib/x86_64-linux-gnu/libgcc_s.so.1 /lib/x86_64-linux-gnu/libgcc_s.so.1`,
  `COPY --from=${javaImage} /opt/java/openjdk /opt/java`,
  ...assets.map(asset=>shellPython(install(asset))),
  "RUN /opt/java/bin/javac --release 17 -encoding UTF-8 -proc:none -d /opt/satscode/java /opt/satscode/java/JsonCodec.java /opt/satscode/java/JsonBridge.java",
  "RUN /opt/node/bin/node --version && /opt/java/bin/java -version && /usr/local/bin/python3.13 --version",
  'RUN printf "#!/bin/sh\\nexec /usr/local/bin/python3.13 -I /opt/satscode/supervisor.py\\n" > /opt/satscode/entrypoint && chmod 0555 /opt/satscode/entrypoint && chmod -R go-w /opt/satscode /opt/node /opt/java && chmod 0700 /run/feedcode && chmod 0755 /work',
  shellPython(manifest),
];
const recipe = {
  format: `feedcode-vercel-image-recipe-${version}`,
  status: "PREPARED_NOT_BUILT_NOT_QUALIFIED",
  platform: "linux/amd64",
  baseImage: base,
  importedImages: [nodeImage, javaImage],
  assets: assets.map(({ name, sha256 }) => ({ name, sha256 })),
  commands,
  ...(wholeVm?{configInstructions,managementUser:"ubuntu",sudoPackage:"1.9.13p3-1+deb12u4"}:{}),
  entrypoint: ["/opt/satscode/entrypoint"],
  start: {cmd:"/usr/local/bin/python3.13",args:["-I","/opt/satscode/supervisor.py"],cwd:"/opt/satscode",sudo:true,stdin:true,detached:true},
  memoryEnforcement:wholeVm?{...resourcePolicy,revision:assets.find(asset=>asset.name==="whole-vm-memory.py").sha256}:{kind:"cgroup-v2-learner-group",bytes:536870912,swapBytes:0,oomGroup:true,delegationRequired:true,
    revision:assets.find(asset=>asset.name==="memory-group.py").sha256},
  gates: {vcrImageReady:"NOT_RUN",learnerMemoryEnforcement:"IMPLEMENTED_NOT_QUALIFIED",exactProviderQualification:"NOT_RUN"},
  paidBuilds: 0,
};
const out = path.join(root, `.ai-agent-kit/runtime/feedcode-vercel-image-${version}`);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  path.join(out, "recipe.json"),
  JSON.stringify(recipe, null, 2) + "\n",
);
fs.writeFileSync(
  path.join(out, "Dockerfile"),
  `FROM ${base}\n${[...commands,...configInstructions].join("\n")}\n`,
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
