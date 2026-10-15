from pathlib import Path
import html,json,re,math
out=Path('docs/sdd'); E=html.escape
css=''' :root{--paper:#f5f5f5;--paper2:#ececec;--ink:#2d3142;--ink-strong:#111111;--muted:#4f5d75;--soft:#5a6580;--accent:#bf4520;--accent-tint:rgba(191,69,32,0.08);--rule:rgba(45,49,66,0.12);--rule-solid:#bfc0c0;--link:#2e5aa8}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 Inter,system-ui,sans-serif}main{max-width:1360px;margin:auto;padding:40px}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.2}h1{font-size:44px}h2{font-size:32px}h3{font-size:20px}p{max-width:100ch}a{color:var(--accent)}nav{display:flex;flex-wrap:wrap;gap:12px}section{padding:32px 0;border-top:1px solid var(--rule)}.eyebrow{font:12px ui-monospace,monospace;letter-spacing:2px;color:var(--accent)}.note{color:var(--muted)}.diagram-container{width:100%;overflow-x:auto}svg{width:100%;min-width:1280px;display:block}svg .name{font:600 12px Inter,system-ui,sans-serif;fill:var(--ink)}svg .sub{font:9px ui-monospace,monospace;fill:var(--muted)}svg .tag{font:8px ui-monospace,monospace;fill:var(--muted)}svg .label{font:8px ui-monospace,monospace;fill:var(--muted)}svg .group{font:600 14px Inter,system-ui,sans-serif;fill:var(--muted)}table{border-collapse:collapse;width:100%;font-size:14px;display:block;overflow:auto}td,th{border:1px solid var(--rule);padding:10px;text-align:left;min-width:140px}code{font:13px ui-monospace,monospace;color:var(--accent)}:focus-visible{outline:2px solid var(--accent);outline-offset:4px}@media(max-width:600px){main{padding:20px}h1{font-size:32px}}@media print{body{background:white;color:#2d3142}main{padding:0}section{break-before:page}a{color:#bf4520}.diagram-container{overflow-x:visible}svg{min-width:0}svg{--paper:#f5f5f5;--paper2:#ececec;--ink:#2d3142;--muted:#4f5d75;--accent:#bf4520;--rule:rgba(45,49,66,0.12);--link:#2e5aa8}}'''
# Diagram coordinates are editorial; arrows use individual ports and only orthogonal segments.
def start(slug,title,desc):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="img" aria-labelledby="{slug}-title {slug}-desc"><title id="{slug}-title">{E(title)}</title><desc id="{slug}-desc">{E(desc)}</desc><defs><marker id="{slug}-arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8" fill="var(--muted)"/></marker></defs>'
def node(x,y,name,sub,tag='COMPONENT',focal=False,fields=None):
 h=104 if fields else 80
 s=f'<g data-node="{E(name)}"><rect x="{x}" y="{y}" width="280" height="{h}" rx="6" fill="var(--paper2)" stroke="var(--accent)"' if focal else f'<g data-node="{E(name)}"><rect x="{x}" y="{y}" width="280" height="{h}" rx="6" fill="var(--paper2)" stroke="var(--muted)"'
 s+=f'/><text x="{x+16}" y="{y+20}" class="tag">{tag}</text><text x="{x+16}" y="{y+44}" class="name">{E(name)}</text><text x="{x+16}" y="{y+64}" class="sub">{E(sub)}</text>'
 if fields:s+=f'<text x="{x+16}" y="{y+84}" class="sub">{E(fields)}</text>'
 return s+'</g>'
def arrow(slug,x1,y1,x2,y2,label='',dashed=False):
 assert x1==x2 or y1==y2
 s=f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="var(--muted)" stroke-width="1.2"'+(' stroke-dasharray="5,4"' if dashed else '')+f' marker-end="url(#{slug}-arrow)"/>'
 if label:
  assert len(label)<=14
  x=(x1+x2)/2;y=y1-16 if y1==y2 else (y1+y2)/2
  w=math.ceil((len(label)*5+16)/8)*8
  if x1==x2:x=x1+8+w/2
  s+=f'<rect x="{x-w/2}" y="{y-10}" width="{w}" height="16" fill="var(--paper)"/><text x="{x}" y="{y}" text-anchor="middle" class="label">{E(label)}</text>'
 return s
figures=[]
def grid(slug,title,desc,nodes,labels,footer):
 # Two independent left-to-right flow lanes; relationship between lanes explained in caption.
 svg=start(slug,title,desc)
 svg+='<text x="60" y="64" class="group">'+E(desc)+'</text>'
 coords=[(60,160),(500,160),(940,160),(60,400),(500,400),(940,400)]
 for row in [0,3]:
  for k in range(2):
   a=row+k;b=a+1
   if labels[a]:svg+=arrow(slug,coords[a][0]+280,coords[a][1]+40,coords[b][0],coords[b][1]+40,labels[a],labels[a].startswith(('DORMANT','PLANNED','PENDING')))
 for i,((name,sub,tag), (x,y)) in enumerate(zip(nodes,coords)):svg+=node(x,y,name,sub,tag,i in [1])
 svg+='<text x="60" y="636" class="label">SOLID = SOURCE RELATION / DECLARED CONFIG; DASHED = DORMANT. CLOUD STATE NOT VERIFIED.</text>'
 svg+='</svg>';save(slug,title,svg,footer)
def save(slug,title,svg,footer):
 doc=f'<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><style>{css}</style><body><main><p class="eyebrow">FEEDCODE · SYSTEM DESIGN</p><h1>{E(title)}</h1><div class="diagram-container">{svg}</div><p class="note">{E(footer)}</p></main></body></html>'
 (out/'diagrams'/f'{slug}.html').write_text(doc);figures.append((slug,title,svg,footer))
grid('01-context','System context','Public reading and sensitive mutations are separate paths.', [('Guest / learner','Browser session','ACTOR'),('Feedcode web','React + Vite SPA','CLIENT'),('Public projections','Firestore SDK + Rules','READ'),('Staff / learner','Authenticated command','ACTOR'),('Firebase callables','Domain authorization','BACKEND'),('Private canonical data','Admin SDK transactions','STORE')],['BROWSE','SDK READ','','CALLABLE','TRANSACTION',''],'Context view groups route families and staff roles. Backend callables re-check authority; client Rules do not constrain Admin SDK.')
grid('02-cloud','Cloud deployment configuration','Declared Firebase resources; no live topology certification.', [('Static build','apps/web/dist','ARTIFACT'),('Firebase Hosting','SPA index.html rewrite','CONFIGURED'),('Browser SPA','Auth + App Check SDK','CLIENT'),('Callable client','HTTPS / us-central1','CLIENT'),('Cloud Functions','Node 22 / maxInstances 2','CONFIGURED'),('Firestore / Storage','Rules + indexes in repo','CONFIGURED')],['PUBLISH PATH','DELIVER','','HTTPS','ADMIN SDK',''],'Arrows describe configured artifact/request relationships, not a deployment performed by this task. RTDB is configured default-deny; Gemini and Vercel Sandbox are detailed separately.')
grid('03-components','Component boundaries','Runtime components and compile-time shared source.', [('Pages + Studio UI','apps/web/src','WEB'),('Client API wrappers','Firebase SDK / httpsCallable','WEB'),('Function handlers','functions/src/index.ts exports','BACKEND'),('Contracts','packages/contracts/src','SOURCE'),('Domain policies','packages/domain/src','SOURCE'),('Handler decisions','Schema / invariants / CAS','BACKEND')],['CALL','HTTPS','','SCHEMA USE','POLICY USE',''],'Bottom lane is a logical source-use relationship, not a runtime network chain or package deployment. API inventory enumerates entry exports; helper classes are not endpoints.')
grid('04-publication','Editorial publication data flow','Approved draft becomes immutable public version.', [('studioContent','id + revision + status','PRIVATE'),('changeStudioContent','Grant + revision + dependencies','CALLABLE'),('publicStudioVersions','Immutable versionKey','PUBLIC'),('Publisher transaction','Same atomic publication','BACKEND'),('publicStudioContent','Current public pointer','PUBLIC'),('PublishedRoute','Pinned public reader','WEB')],['PUBLISH','CREATE','','POINTER WRITE','SDK READ',''],'Lanes show two projections of one transaction, not sequential independent commits. studioLive/publication history/audit/receipt remain in the same mutation boundary; restore creates a draft.')
grid('05-security','Trust boundaries','Auth identity and business authority are separate controls.', [('Untrusted browser','Auth + App Check tokens','CLIENT'),('Callable admission','Schema + activation gate','BOUNDARY'),('Scope / owner checks','Current grant + expiry + org','POLICY'),('Authorized command','Request ID + fingerprint','COMMAND'),('Firestore transaction','CAS + receipt + audit','COMMIT'),('Public projection','Allowlisted reader shape','OUTPUT')],['VERIFY','AUTHORIZE','','ATOMIC WRITE','PUBLISH ONLY',''],'Secure paved road pattern. Forbidden route: browser direct write to private authoring/grants/audit; Rules deny it. App Check does not replace handler authorization. Publication applies only to approved public shapes.')
grid('06-execution','Execution migration in progress','Vercel 3.8.0 helpers exist; public runtime registration is empty.', [('DSA V1 Run / Submit','Auth / App Check / exact selection','EXPORTED'),('Execution registration','Empty runtime entries','CLOSED'),('Public Run / Submit','Activation NOT_READY','BLOCKED'),('Vercel SDK boundary','3.8.0 pin / captured transport','IN PROGRESS'),('START + capacity helpers','Bound fences / two-slot planner','IN PROGRESS'),('Qualified provider composition','Live proof + full tuple acceptance','PENDING')],['LOOKUP','FAIL CLOSED','','PLANNED USE','PENDING PROOF',''],'Two separate source/development lanes, not an active provider pipeline. Legacy run/submit remains unavailable. DSA V1 reader/capabilities/status exports are source facts; registration is empty. SDK/profile/fence helpers do not prove live isolation, final-cost evidence or accepted learner execution. Firebase remains backend/Hosting; AI Workspace deferred.')
grid('07-ai-analytics','AI and analytics integrations','Ask is blocked; telemetry is conditional and consent-based.', [('Ask UI','Message + request identity','WEB'),('sendAssistantMessage','Exported Genkit flow','BLOCKED'),('Unavailable result','No model invocation','CURRENT'),('Public route activity','Sanitized content-free events','WEB'),('Consent + config gate','Production / reviewed / G-ID','POLICY'),('Firebase Analytics','Conditional SDK integration','EXTERNAL')],['CALLABLE','FAIL CLOSED','','ALLOWLIST','OPT IN',''],'Gemini provider source exists separately and is not the callable path. AI Builder learning content is not inference. Analytics production configuration and consent are required; provider settings were not read live.')
grid('08-release','CI and release boundaries','Signed admission and closed-bootstrap are separate from full release.', [('Push / PR / workflow dispatch','Current release.yml policy','CI'),('Quality + candidate preparation','Source/artifact identity','CI'),('Signed admission verification','Candidate-bound proof','GATE'),('Closed-bootstrap qualification','Exact approval / no issuance deploy','CONTROL'),('Ordered deploy + readback','Single CI release owner','CONTROL'),('Full DSA acceptance','All advertised tuples + live proof','PENDING')],['PREPARE','VERIFY','','APPROVED STEP','READBACK',''],'Current release workflow contains gated deployment stages; old local-only workflow is superseded. Qualify-bootstrap issues evidence without deploying; deployment and full DSA activation require different gates. This documentation lane did not execute CI, deploy, activate public execution or run paid provider probes.')
# Entity model: application references, no SQL FKs. Straight lines, readable cardinalities.
slug='09-data-model';svg=start(slug,'Logical document relationships','Firestore application references and subcollections, not SQL foreign keys.')
for row in [160,400]:
 svg+=arrow(slug,340,row+48,500,row+48,'1 TO N')
 svg+=arrow(slug,780,row+48,940,row+48,'0..N REFS' if row==400 else '1 TO N')
for x,y,n,s,f in [(60,160,'User','users/{uid}','# uid'),(500,160,'Project work','users/{uid}/projectWork','# resourceId / ownerUid'),(940,160,'Project attempts','studioProjectAttempts','# versionKey / commit identity'),(60,400,'Editorial content','studioContent/{id}','# id / revision / status'),(500,400,'Publication versions','publications + public versions','# versionKey / revision'),(940,400,'Pinned dependencies','Application version references','# dependency version keys')]:svg+=node(x,y,n,s,'ENTITY',x==60,fields=f)
svg+='<text x="60" y="636" class="label">CARDINALITY IS LOGICAL OWNERSHIP / REFERENCE; PROJECT DETAIL AND ALL COLLECTIONS ARE IN CHAPTER 06.</text></svg>'
save(slug,'Logical document relationships',svg,'Conceptual document model. A user has project-work records; each work can produce attempts. Content has versioned publications; each publication may reference zero or more pinned versions, and a target version can be shared by many publications. No SQL FK or exclusive dependency ownership is implied. Enrollments, reviews, evidence and other aggregates are documented separately.')
def sequence(slug,title,actors,steps,footer):
 svg=start(slug,title,footer[:115]);xs=[160,480,800,1120]
 for x in xs:svg+=f'<line x1="{x}" y1="180" x2="{x}" y2="600" stroke="var(--rule)" stroke-dasharray="4,4"/>'
 # message labels above stroke; lifeline crossings are intentionally sequence notation.
 for i,(a,b,msg) in enumerate(steps):
  y=220+i*56
  svg+=arrow(slug,xs[a],y,xs[b],y,msg)
 for i,a in enumerate(actors):
  svg+=f'<rect x="{xs[i]-100}" y="80" width="200" height="80" rx="6" fill="var(--paper2)" stroke="var(--rule)"/><text x="{xs[i]}" y="124" text-anchor="middle" class="name">{E(a)}</text>'
 svg+='<text x="60" y="656" class="label">ORDERED MESSAGES; RETURN / FAILURE AND ATOMICITY DETAILS IN CHAPTERS 05 AND 07.</text></svg>'
 save(slug,title,svg,footer)
sequence('10-mutation-sequence','Mutation and lost-response recovery',['Browser','Callable','Authorization','Firestore'],[(0,1,'SAME REQUEST'),(1,2,'CHECK SCOPE'),(2,1,'CURRENT GRANT'),(1,3,'CAS + RECEIPT'),(3,1,'COMMIT RESULT'),(1,0,'RESULT / LOSS'),(0,1,'RETRY SAME ID')],'Canonical write, receipt and audit are atomic. Retry keeps payload/identity; handler re-checks current rights and reads receipt. Changed payload or revoked rights is denied. Provider calls never execute inside this transaction.')
sequence('11-risk-sequence','Adaptive verification sequence',['Browser','Protection','Firestore','Assessment'],[(0,1,'ASSESS INTENT'),(1,2,'RESERVE'),(1,3,'VERIFY TOKEN'),(3,1,'RISK RESULT'),(1,2,'SAVE DECISION'),(1,0,'ALLOW / STEPUP'),(0,1,'BOUND RETRY')],'This is the enforced-mode logical exchange. Off bypasses risk assessment; observe does not enforce. Challenge is conditional; replay/token/operation/payload/expiry checks and consume protect the authorized mutation. Live assessment configuration is not verified.')
from build_extra import build_extra
build_extra(start, arrow, save)

# Keep full legal job transitions in machine-readable source-derived inventory rather than a simplified fake state machine.
p=Path('packages/domain/src/execution-job.ts').read_text(); block=re.search(r'const transitions[^=]*=\s*(\{.*?\n\});',p,re.S)[1]
(out/'evidence/job-transitions.txt').write_text(block+'\n')
# Small safe Markdown rendering for standalone document: no remote assets or scripts.
def inline(t):
 t=E(t);t=re.sub(r'`([^`]+)`',r'<code>\1</code>',t);t=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',t)
 return re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'<a href="\2">\1</a>',t)
def markdown(s):
 lines=s.splitlines();res=[];i=0
 while i<len(lines):
  line=lines[i]
  if line.startswith('|'):
   table=[]
   while i<len(lines) and lines[i].startswith('|'):table.append(lines[i]);i+=1
   res.append('<table>')
   for j,row in enumerate(table):
    if re.match(r'^\|[\s:|\-]+$',row):continue
    tag='th' if j==0 else 'td';res.append('<tr>'+''.join(f'<{tag}>{inline(c.strip())}</{tag}>' for c in row.strip('|').split('|'))+'</tr>')
   res.append('</table>');continue
  m=re.match(r'^(#{1,4}) (.*)',line)
  if m:
   level=2 if len(m[1])==1 else max(3,len(m[1]));res.append(f'<h{level}>{inline(m[2])}</h{level}>')
  elif line.strip() and line!='---':res.append('<p>'+inline(line)+'</p>')
  i+=1
 return '\n'.join(res)
index=f'<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Feedcode · System Design Document</title><style>{css}</style><body><main><p class="eyebrow">FEEDCODE / SATSUNICCODE · SDD · 2026-10-14</p><h1>Toàn cảnh hệ thống.<br>Từ cloud đến domain.</h1><p>Source snapshot có truy vết · {len(list(out.glob('[0-9]*.md')))} chương · {len(figures)} sơ đồ · source/config chưa đồng nghĩa deployed cloud.</p><p class="note">Production: NOT_READY · Live cloud inventory: NOT_VERIFIED · Không thay đổi ứng dụng hoặc hạ tầng.</p><nav>'
for slug,title,svg,footer in figures:index+=f'<a href="#{slug}">{E(title)}</a>'
index+='</nav>'
for slug,title,svg,footer in figures:index+=f'<section id="{slug}"><h2>{E(title)}</h2><div class="diagram-container">{svg}</div><p class="note">{E(footer)}</p></section>'
index+='<section><h2>SDD chi tiết</h2><nav>'
for p in sorted(out.glob('[0-9]*.md')):index+=f'<a href="#{p.stem}">{E(p.stem)}</a>'
index+='</nav></section>'
for p in sorted(out.glob('[0-9]*.md')):index+=f'<section id="{p.stem}">'+markdown(p.read_text())+'</section>'
index+='<section><h2>Evidence</h2><p><a href="README.md">Mục lục Markdown</a> · <a href="evidence/source-manifest.json">Source hashes</a> · <a href="evidence/api-inventory.json">API inventory</a> · <a href="evidence/completion.md">Validation và review</a></p><p>Fidelity: mỗi sơ đồ gom nhóm tối đa 8 component; chi tiết routes, functions, collections, transitions và controls được giữ trong các chương và inventory. Không bỏ chi tiết để suy ra full production readiness. Typography dùng Georgia/system sans/system mono để đọc offline; chưa bundle font brand.</p></section></main></body></html>'
(out/'index.html').write_text(index)
(out/'evidence/diagram-spec.json').write_text(json.dumps({'skill':'diagram-design','format':'self-contained HTML + inline SVG','size':'doc-wide 1280x720','audience':'engineer','detail':'balanced; split by concern','style':'diagram-design shipped default light colors; system font fallback; explicitly requested by user','diagrams':[{'slug':s,'title':t} for s,t,_,_ in figures]},indent=2))
print('Created',len(figures),'diagrams and standalone index.html')
