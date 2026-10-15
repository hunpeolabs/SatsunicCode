"""Build + verify the documentation package; never execute application or cloud commands."""
from pathlib import Path
import subprocess,sys,os,json,hashlib
repo=Path(__file__).resolve().parents[3]
os.chdir(repo)
os.environ["PYTHONDONTWRITEBYTECODE"]="1"
tools=repo/'docs/sdd/tools'
def run(*args):subprocess.run(list(args),check=True)
for name in ['build_content.py'] :run(sys.executable,str(tools/name))
run('node',str(tools/'build_inventory.mjs'))
run(sys.executable,str(tools/'build_supplement.py'))
run(sys.executable,str(tools/'build_migration.py'))
run(sys.executable,str(tools/'build_diagrams.py'))
# The HTML/SVG builder must regenerate deterministically for the same inputs.
files=sorted((repo/'docs/sdd').glob('*.html'))+sorted((repo/'docs/sdd/diagrams').glob('*.html'))
before={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
run(sys.executable,str(tools/'build_diagrams.py'))
assert all(hashlib.sha256(Path(p).read_bytes()).hexdigest()==h for p,h in before.items()),'Non-deterministic diagrams'
(repo/'docs/sdd/evidence/rebuild.json').write_text(json.dumps({'status':'PASSED','files':len(files),'scope':'same-input HTML/SVG byte-identical regeneration'},indent=2)+'\n')
run('node',str(tools/'render_offline.mjs'))
run(sys.executable,str(tools/'check_renderer.py'))
run(sys.executable,str(tools/'check_validator.py'))
run(sys.executable,str(tools/'validate.py'))
print('SDD build and validation PASSED; browser rendering NOT_VERIFIED; cloud NOT_VERIFIED; product NOT_READY')
