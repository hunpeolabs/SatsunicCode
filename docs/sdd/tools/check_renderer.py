"""Verify offline renderer fails before processing external/active SVG content."""
from pathlib import Path
import tempfile,subprocess,json,re
source=Path('docs/sdd/diagrams/01-context.html').read_text()
cases={'script':'<script>alert(1)</script>','external image':'<image href="https://example.invalid/do-not-fetch.png"/>','foreign object':'<foreignObject/>','XML entity':'<!ENTITY test SYSTEM "file:///nonexistent-do-not-read">'}
results=[]
with tempfile.TemporaryDirectory(prefix='sdd-render-negative-') as temp:
    root=Path(temp);(root/'diagrams').mkdir()
    for name,insert in cases.items():
        html=source.replace('</defs>','</defs>'+insert,1)
        (root/'diagrams/bad.html').write_text(html)
        r=subprocess.run(['node','docs/sdd/tools/render_offline.mjs',str(root)],capture_output=True,text=True)
        if not r.returncode or 'Active/external vector resource' not in r.stderr:raise AssertionError('Renderer did not reject '+name+' '+r.stderr)
        results.append({'case':name,'status':'PASSED','reason':'rejected before rasterization; no external resource access'})
Path('docs/sdd/evidence/renderer-negative-cases.json').write_text(json.dumps(results,indent=2)+'\n')
print('Renderer safety cases:',len(results),'PASSED')
