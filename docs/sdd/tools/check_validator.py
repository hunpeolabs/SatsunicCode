"""Negative verification: the geometry gate must reject realistic corrupt artifacts."""
from pathlib import Path
import re,json
from validate import verify_svg,Document
source=Path('docs/sdd/diagrams/01-context.html').read_text()
svg=re.search(r'<svg\b[\s\S]*?</svg>',source)[0]
assert not verify_svg(svg)
cases={
 'diagonal connector':svg.replace('x2="500" y2="200"','x2="500" y2="204"',1),
 'off-grid node':svg.replace('x="60" y="160" width="280"','x="61" y="160" width="280"',1),
 'label mask on node':svg.replace('x="396" y="174"','x="80" y="174"',1),
 'connector transit':svg.replace('</svg>','<line x1="40" y1="180" x2="380" y2="180" marker-end="url(#01-context-arrow)"/></svg>'),
 'overlapping strokes':svg.replace('</svg>','<line x1="340" y1="200" x2="500" y2="200" marker-end="url(#01-context-arrow)"/></svg>'),
 'node text overflow':svg.replace('Guest / learner','Guest / learner '+'long '*40),
 'focal overuse':svg.replace('stroke="var(--muted)"/><text','stroke="var(--accent)"/><text'),
 'crossing without bridge':svg.replace('</svg>','<line x1="420" y1="180" x2="420" y2="220" marker-end="url(#01-context-arrow)"/></svg>'),
}
# Use a guaranteed inserted opaque mask rather than relying on generated label x.
cases['label mask on node']=svg.replace('</svg>','<rect x="80" y="180" width="40" height="16" fill="var(--paper)"/></svg>')
results=[]
for name,bad in cases.items():
 errors=verify_svg(bad)
 if not errors:raise AssertionError('Validator accepted corruption: '+name)
 results.append({'case':name,'status':'PASSED','rejected_with':errors[0]})
doc=Document();doc.feed('<a href="#missing">bad</a><div id="duplicate"></div><div id="duplicate"></div>')
assert len(doc.ids)!=len(set(doc.ids)) and doc.links[0][1:] not in doc.ids
results.append({'case':'duplicate IDs and missing anchor detectable','status':'PASSED'})
Path('docs/sdd/evidence/validator-negative-cases.json').write_text(json.dumps(results,indent=2)+'\n')
print('Negative validator cases:',len(results),'PASSED')
