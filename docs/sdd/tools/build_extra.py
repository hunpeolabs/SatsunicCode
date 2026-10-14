"""Additional source-grounded views; coordinates are fixed editorial geometry."""
from html import escape

def build_extra(start, arrow, save):
    def box(x,y,name,sub,tag='COMPONENT',w=280,h=80,focal=False):
        stroke='var(--accent)' if focal else 'var(--muted)'
        return (f'<g data-node="{escape(name)}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="var(--paper2)" stroke="{stroke}"/>'
                f'<text x="{x+16}" y="{y+20}" class="tag">{escape(tag)}</text>'
                f'<text x="{x+16}" y="{y+44}" class="name">{escape(name)}</text>'
                f'<text x="{x+16}" y="{y+64}" class="sub">{escape(sub)}</text></g>')
    def elbow(slug,points,dashed=False):
        # Rounded 8px Manhattan elbows; no hidden diagonal joins.
        (x,y),*rest=points;d=f'M{x} {y}'
        for i,(nx,ny) in enumerate(rest):
            px,py=points[i]
            if i==len(rest)-1:d+=f' L{nx} {ny}';continue
            ax,ay=rest[i+1];sx=0 if nx==px else (1 if nx>px else -1);sy=0 if ny==py else (1 if ny>py else -1)
            tx=0 if ax==nx else (1 if ax>nx else -1);ty=0 if ay==ny else (1 if ay>ny else -1)
            d+=f' L{nx-sx*8} {ny-sy*8} Q{nx} {ny} {nx+tx*8} {ny+ty*8}'
        dash=' stroke-dasharray="5,4"' if dashed else ''
        return f'<path data-connector="orthogonal" data-route="'+ ';'.join(f'{x},{y}' for x,y in points)+f'" d="{d}" fill="none" stroke="var(--muted)"{dash} marker-end="url(#{slug}-arrow)"/>'
    def edge_label(x,y,text):
        w=((len(text)*5+23)//8)*8
        return f'<rect x="{x}" y="{y-10}" width="{w}" height="16" fill="var(--paper)"/><text x="{x+w/2}" y="{y}" text-anchor="middle" class="label">{escape(text)}</text>'
    def footer():return '<text x="60" y="656" class="label">SOURCE / CONFIGURATION VIEW. DORMANT AND DENIED RESOURCES ARE MARKED. LIVE CLOUD NOT VERIFIED.</text></svg>'
    slug='12-firebase-topology';s=start(slug,'Firebase resource topology','Declared administrative scopes, identity admission and allowed storage paths.')
    # Zones are administrative/resource groupings, not invented VPC/private-network boundaries.
    for x,name in [(40,'IDENTITY / DISABLED RESOURCE'),(480,'CLIENT / COMPUTE'),(920,'MANAGED RESOURCES')]:
        s+=f'<rect x="{x}" y="64" width="320" height="520" rx="8" fill="var(--paper)" stroke="var(--rule)"/><text x="{x+16}" y="88" class="label">{name}</text>'
    s+=arrow(slug,940,160,780,160,'DELIVER')
    s+=arrow(slug,640,200,640,300,'CALLABLE')
    s+=arrow(slug,340,340,500,340,'IDENTITY')
    s+=elbow(slug,[(340,520),(420,520),(420,364),(500,364)])
    s+=arrow(slug,780,340,940,340,'ADMIN SDK')
    s+=elbow(slug,[(780,364),(860,364),(860,520),(940,520)])
    s+=elbow(slug,[(780,184),(900,184),(900,316),(940,316)])
    s+=edge_label(908,248,'SDK READ')+edge_label(428,440,'APP CHECK')+edge_label(868,440,'FILE I/O')
    for a in [(60,120,'Realtime Database','Configured / read+write denied','DENIED'),(60,300,'Firebase Auth','Session identity / no domain grants','IDENTITY'),(60,480,'App Check','Enterprise token admission','BOUNDARY'),(500,120,'Browser SPA','React / Vite / SDK reads','CLIENT'),(500,300,'Callable Functions','us-central1 / Node 22','COMPUTE'),(940,120,'Firebase Hosting','Static artifact / SPA rewrite','DELIVERY'),(940,300,'Firestore','Rules for SDK / Admin bypass','STORE'),(940,480,'Cloud Storage','Public SDK + mediated private files','STORE')]:s+=box(*a,focal=a[2]=='Callable Functions')
    s+=footer();save(slug,'Firebase resource topology',s,'Zone borders group resources; they do not assert VPCs, network isolation or deployed inventory. Browser→Firestore is the explicit direct SDK path. Auth/App Check edges denote admission inputs, not a server-to-server hop for every request. Private file traffic uses the callable; company upload/public logo SDK paths remain detailed in chapter 06.')
    slug='13-management';s=start(slug,'Studio management decomposition','Editorial grants and management grants remain separate authority domains.')
    coords=[(60,140),(500,140),(940,140),(60,420),(500,420),(940,420)]
    for y in [180,460]:s+=arrow(slug,340,y,500,y,'CURRENT GRANT')+arrow(slug,780,y,940,y,'SCOPED DATA')
    values=[('Editorial staff','studioAccess / roles + track','ACTOR'),('Editorial handler','Content review / publication','CALLABLE'),('Private + public content','Immutable publication boundary','DATA'),('Scoped management staff','Management grant + org membership','ACTOR'),('Management handlers','Projects / support / team / imports','CALLABLE'),('Private management data','Owner / reviewer / assignee filters','DATA')]
    for (x,y),a in zip(coords,values):s+=box(x,y,*a,focal=a[0]=='Management handlers')
    s+=footer();save(slug,'Studio management decomposition',s,'Management access does not grant arbitrary private editorial, salary or learner access. Handler families are grouped here; exact endpoint/source lines, scoped permissions and schema symbols are preserved in chapters 12–14.')
    slug='14-execution-lifecycle';s=start(slug,'Execution job lifecycle','Dormant module: selected legal paths; complete transition table in chapter 12.')
    xs=[60,292,524,756,988]
    for i,label in enumerate(['SEND','QUEUED','START','GRADE']):s+=arrow(slug,xs[i]+184,200,xs[i+1],200,label)
    s+=arrow(slug,384,240,384,340,'UNCERTAIN')
    s+=elbow(slug,[(476,380),(616,380),(616,240)],True)
    s+=edge_label(508,364,'READBACK')
    s+=arrow(slug,152,240,152,520,'PRE-CANCEL')
    s+=arrow(slug,848,240,848,520,'INFRA FAILURE')
    for x,name,sub in zip(xs,['PREPARED','DISPATCHING','QUEUED','RUNNING','EVALUATED'],['Bound request','One claim','Receipt known','No verdict yet','Trusted proof']):s+=box(x,160,name,sub,'STATE',184,80,name=='EVALUATED')
    s+=box(292,340,'UNKNOWN','Reconcile / no redispatch','WAIT',184)
    s+=box(60,520,'CANCELLED','Before dispatch only','TERMINAL',184)
    s+=box(756,520,'FAILED_INFRA','No verified solve','TERMINAL',184)
    s+=footer();save(slug,'Execution job lifecycle',s,'This is a selected-path state view, not the full transition specification. Direct finalization and failure edges from other states are in the source-derived legal-transition table. All terminal states absorb; no UNKNOWN→DISPATCHING. Post-dispatch cancel is intent only and does not release money.')
    slug='15-asset-boundary';s=start(slug,'Private asset upload boundary','File I/O is outside Firestore transactions, with authorization rechecks.')
    for y in [180,460]:s+=arrow(slug,340,y,500,y,'AUTHORIZE')+arrow(slug,780,y,940,y,'CHECK / COMMIT')
    vals=[('Authenticated upload','Bound request + bytes + MIME','INPUT'),('Admission transaction','Scope / quota / staged metadata','CONTROL'),('Storage staging','Write + byte/hash readback','I/O'),('Result before finalize','Current actor + asset identity','INPUT'),('Final authorization','Recheck current scope / state','CONTROL'),('Ready asset + receipt','Only confirmed bytes are ready','COMMIT')]
    for (x,y),a in zip([(60,140),(500,140),(940,140),(60,420),(500,420),(940,420)],vals):s+=box(x,y,*a,focal=a[0]=='Ready asset + receipt')
    s+=footer();save(slug,'Private asset upload boundary',s,'Two rows are pre-I/O and post-I/O phases of one operation. Company logo publication has a separate path. PNG/PDF signatures and UTF-8 validation are bounded format checks, not malware scanning; no scanner is claimed. Timeout remains staged/unknown until authorized readback.')
