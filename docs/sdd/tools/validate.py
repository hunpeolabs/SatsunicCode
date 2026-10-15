"""Fail-closed source, link and SVG geometry validation; no application execution."""
from pathlib import Path
from html.parser import HTMLParser
import argparse,json,re,hashlib,math,xml.etree.ElementTree as ET,subprocess,sys

class Document(HTMLParser):
    def __init__(self): super().__init__(); self.ids=[]; self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='a':self.links.append(a.get('href',''))

def local_name(el):return el.tag.rsplit('}',1)[-1]
def rect(el):return tuple(float(el.get(k,0)) for k in ['x','y','width','height'])
def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>0.01 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>0.01

def verify_svg(fragment):
    errors=[];root=ET.fromstring(fragment);nodes=[];masks=[];segments=[]
    for g in root.iter():
        if g.get('data-node'):
            rs=[x for x in g if local_name(x)=='rect'];assert rs
            bounds=rect(rs[0]);nodes.append((g.get('data-node'),bounds))
            if any(abs(v/4-round(v/4))>0.001 for v in bounds):errors.append('node off 4px grid: '+g.get('data-node'))
            for t in g:
                if local_name(t)!='text':continue
                text=''.join(t.itertext());sz=12 if t.get('class')=='name' else 9 if t.get('class')=='sub' else 8
                estimate=len(text)*sz*(0.65 if t.get('class')=='name' else 0.62)
                if float(t.get('x'))+estimate > bounds[0]+bounds[2]-12:errors.append('text width estimate exceeds node: '+text)
    for i,(name,b) in enumerate(nodes):
        if b[0]<40 or b[1]<40 or b[0]+b[2]>1240 or b[1]+b[3]>660:errors.append('node outside safe area: '+name)
        for n,c in nodes[i+1:]:
            if overlap(b,c):errors.append('overlapping nodes: '+name+' / '+n)
    focal=[g for g in root.iter() if g.get('data-node') and any(c.get('stroke')=='var(--accent)' for c in g)]
    if len(focal)>2:errors.append('more than two focal nodes')
    for el in root.iter():
        tag=local_name(el)
        if tag=='rect' and el.get('fill')=='var(--paper)' and not el.get('stroke'):masks.append(rect(el))
        if tag=='line' and el.get('marker-end'):
            p=(float(el.get('x1')),float(el.get('y1')));q=(float(el.get('x2')),float(el.get('y2')))
            if p[0]!=q[0] and p[1]!=q[1]:errors.append('diagonal connector')
            segments.append((p,q,el))
        if tag=='path' and el.get('data-connector'):
            ps=[tuple(map(float,v.split(','))) for v in el.get('data-route').split(';')]
            for p,q in zip(ps,ps[1:]):
                if p[0]!=q[0] and p[1]!=q[1]:errors.append('nonorthogonal path')
                segments.append((p,q,el))
            if ' Q' not in el.get('d',''):errors.append('elbow missing rounding')
    for m in masks:
        for name,b in nodes:
            if overlap(m,b):errors.append('label mask overlaps node: '+name)
    for p,q,el in segments:
        # Positive interior intersection; endpoint touching is allowed.
        bounds=(min(p[0],q[0]),min(p[1],q[1]),abs(p[0]-q[0]),abs(p[1]-q[1]))
        for name,b in nodes:
            inside=(p[0]==q[0] and b[0]<p[0]<b[0]+b[2] and min(p[1],q[1])<b[1]+b[3] and max(p[1],q[1])>b[1]) or (p[1]==q[1] and b[1]<p[1]<b[1]+b[3] and min(p[0],q[0])<b[0]+b[2] and max(p[0],q[0])>b[0])
            if inside:errors.append('connector enters node interior: '+name)
    for m in masks:
        for p,q,_ in segments:
            crosses=(p[0]==q[0] and m[0]<p[0]<m[0]+m[2] and min(p[1],q[1])<m[1]+m[3] and max(p[1],q[1])>m[1]) or (p[1]==q[1] and m[1]<p[1]<m[1]+m[3] and min(p[0],q[0])<m[0]+m[2] and max(p[0],q[0])>m[0])
            if crosses:errors.append('connector passes through label mask')
    # Do not apply to sequence lifelines (not marker connectors). Unique message y avoids overlaps.
    for i,(p,q,a) in enumerate(segments):
        for u,v,b in segments[i+1:]:
            if a is b:continue
            if p[1]==q[1]==u[1]==v[1] and min(max(p[0],q[0]),max(u[0],v[0]))>max(min(p[0],q[0]),min(u[0],v[0])):errors.append('shared horizontal stroke')
            if p[0]==q[0]==u[0]==v[0] and min(max(p[1],q[1]),max(u[1],v[1]))>max(min(p[1],q[1]),min(u[1],v[1])):errors.append('shared vertical stroke')
            h=(p,q) if p[1]==q[1] else (u,v) if u[1]==v[1] else None
            vert=(u,v) if p[1]==q[1] else (p,q)
            if h and vert[0][0]==vert[1][0] and min(h[0][0],h[1][0])<vert[0][0]<max(h[0][0],h[1][0]) and min(vert[0][1],vert[1][1])<h[0][1]<max(vert[0][1],vert[1][1]):errors.append('connector crossing without bridge')
    return errors

def validate(root,repo,skill,run_self=True):
    results=[]
    for p in sorted(root.rglob('*.html')):
        text=p.read_text();doc=Document();doc.feed(text);errors=[]
        if len(doc.ids)!=len(set(doc.ids)):errors.append('duplicate IDs')
        for link in doc.links:
            target,_,anchor=link.partition('#')
            if not target:
                if anchor not in doc.ids:errors.append('missing anchor '+link)
            elif re.match(r'\w+:',target):errors.append('external link unexpected '+target)
            elif not (p.parent/target).resolve().exists():errors.append('missing local link '+link)
        for svg in re.findall(r'<svg\b[\s\S]*?</svg>',text):errors+=verify_svg(svg)
        if run_self:
            r=subprocess.run([sys.executable,str(skill/'scripts/self_check.py'),str(p)],capture_output=True,text=True)
            if r.returncode:errors.append(r.stdout+r.stderr)
        # User requested default light palette; reject legacy mint/dark values.
        if any(c in text.lower() for c in ['#65e7c2','#0c1517','#08765d']):errors.append('legacy mint/dark palette')
        for token in ['--paper:#f5f5f5','--ink:#2d3142','--accent:#bf4520']:
            if token not in text:errors.append('missing default token '+token)
        results.append({'file':str(p.relative_to(root)),'status':'FAILED' if errors else 'PASSED','errors':errors})
    # Active provider cleanup; historical bytes are retained only in the outside-repo archive.
    retired_errors=[]
    for p in root.rglob('*'):
        if p.is_file() and p.suffix in ['.md','.py','.mjs','.json','.html','.txt'] and p.name!='validation.json':
            # Assemble the retired token so the scanner does not flag its own implementation.
            token='mo'+'dal'
            if re.search(r'(?i)\b'+token+r'\b',p.read_text()):retired_errors.append(str(p.relative_to(root)))
    results.append({'check':'retired provider absence in active SDD','status':'FAILED' if retired_errors else 'PASSED','errors':retired_errors})
    # Markdown local links, including source references outside docs package.
    md_errors=[]
    for p in root.rglob('*.md'):
        for target in re.findall(r'\[[^\]]+\]\(([^)]+)\)',p.read_text()):
            f=target.split('#')[0]
            if f and not re.match(r'\w+:',f) and not (p.parent/f).exists():md_errors.append(str(p.relative_to(root))+': '+target)
    results.append({'check':'Markdown links','status':'FAILED' if md_errors else 'PASSED','errors':md_errors})
    drift=[];manifest=json.loads((root/'evidence/source-manifest.json').read_text())
    for f in manifest['files']:
        p=repo/f['path']
        if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest()!=f['sha256']:drift.append(f['path'])
    known={f['path'] for f in manifest['files']}
    scan=set()
    for folder in ['apps/web/src','functions/src','packages/contracts/src','packages/domain/src','tests/unit','tests/integration','tests/rules','tests/e2e','scripts/release']:
        scan.update(str(p.relative_to(repo)) for p in (repo/folder).rglob('*') if p.is_file() and p.suffix in ['.ts','.tsx','.css','.mjs'])
    drift.extend('ADDED: '+p for p in sorted(scan-known))
    results.append({'check':'source freshness','count':len(manifest['files']),'status':'FAILED' if drift else 'PASSED','errors':drift})
    anchor_errors=[]
    for a in json.loads((root/'evidence/claim-traceability.json').read_text()):
        lines=(repo/a['source']).read_text().splitlines()
        if a['line']>len(lines) or not re.search(a['pattern'],lines[a['line']-1]):anchor_errors.append(a['id'])
    results.append({'check':'exact claim anchors','status':'FAILED' if anchor_errors else 'PASSED','errors':anchor_errors})
    render_errors=[]
    render_file=root/'evidence/offline-render.json'
    if not render_file.exists():render_errors.append('missing offline raster evidence')
    else:
        renders=json.loads(render_file.read_text())
        expected={p.name for p in (root/'diagrams').glob('*.html')}
        if {r['diagram'] for r in renders}!=expected:render_errors.append('render inventory differs from diagram inventory')
        for r in renders:
            doc=root/'diagrams'/r['diagram'];png=root/r['png']
            if not doc.exists() or hashlib.sha256(doc.read_bytes()).hexdigest()!=r.get('source_html_sha256'):render_errors.append('stale render input '+r['diagram'])
            if not png.exists() or hashlib.sha256(png.read_bytes()).hexdigest()!=r.get('png_sha256'):render_errors.append('stale raster bytes '+r['diagram'])
    results.append({'check':'offline render evidence binding','status':'FAILED' if render_errors else 'PASSED','errors':render_errors})
    return results

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path('docs/sdd'));ap.add_argument('--repo',type=Path,default=Path.cwd());ap.add_argument('--skill',type=Path,default=Path.home()/'.codex/skills/diagram-design');args=ap.parse_args()
    results=validate(args.root,args.repo,args.skill);target=args.root/'evidence/validation.json';target.write_text(json.dumps(results,indent=2)+'\n')
    failed=[r for r in results if r['status']!='PASSED'];print(json.dumps({'checks':len(results),'failed':failed},indent=2));return bool(failed)
if __name__=='__main__':sys.exit(main())
