from pathlib import Path
import json,hashlib,uuid
root=Path.cwd();out=root/'docs/evidence/first-production-release/dsa-editorial-manifest';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
index=json.loads((root/'content/original/dsa/public-index.generated.json').read_text())
artifacts=json.loads((root/'functions/src/execution/public-artifacts.generated.json').read_text())['artifacts'];byrev={a['revision']:a for a in artifacts}
sourcefiles=['content/original/dsa/public-index.generated.json','content/original/dsa/public-archive.generated.json','functions/src/execution/public-artifacts.generated.json','functions/src/execution/public-registry.ts','functions/src/studio.ts','functions/src/studio-dsa.ts','packages/domain/src/studio-dsa.ts','packages/contracts/src/dsa-public.ts','docs/evidence/first-production-release/editorial-grant-readback.json']
sourcefiles.extend(['apps/web/src/features/workspace/dsa-public-archive-loader.ts','tests/unit/dsa-public-loader.test.ts'])
sourcefiles.extend(['packages/contracts/src/dsa-published-reader.ts','tests/unit/dsa-publication-title-normalization.test.ts'])
sourcefiles.extend(['content/original/dsa/public-revisions.ts','content/original/dsa/schema.ts','content/original/js/schema.ts','content/original/js/public-invocations.ts','content/private/js/public-invocation-expected.ts'])
sourcefiles.extend(str(p) for p in sorted(Path('content/original/dsa/archive').glob('*.json')))
rows=[];actions=[]
for entry in index['entries']:
 a=byrev[entry['revision']]; binding={k:entry[k] for k in ['slug','revision','interface','hashFormat','publicArtifactHash']}
 source='content/original/dsa/'+entry['chunk']+'.ts' if entry['chunk']!='js-semantics' else 'content/original/js/public.ts'
 assert (root/source).exists(),source
 sourcefiles.append(source)
 for locale in ['en','vi']:
  cid='release-'+entry['revision']+'-'+locale
  rights=('Source: '+source+'. Independent draft; rights review pending.' if locale=='en' else 'Nguồn: '+source+'. Bản thảo tự biên soạn, chờ kiểm duyệt quyền sử dụng.')
  outcome=('Implement the following behavior: ' if locale=='en' else 'Viết lời giải đáp ứng yêu cầu: ')+a['statement'][locale]
  inp={'format':'studio-dsa-bound-v1','kind':'challenge','track':'dsa','slug':entry['slug'],'locale':locale,'binding':binding,'title':a['title'][locale].strip(),'difficulty':a['difficulty'],'rights':rights,'outcome':outcome,'relatedIds':[]}
  inputhash=hashlib.sha256(json.dumps(inp,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
  row={'id':cid,'input':inp,'inputCanonicalSha256':inputhash,'source':{'path':source,'sha256':sha(root/source),'artifactRevision':a['revision'],'artifactHash':entry['publicArtifactHash'],'authorship':a['authorship']},'dependencyDecision':{'relatedIds':[],'expectedDependencyKeys':[],'reason':'Standalone source artifact; no required Studio publication links declared. Algorithm topic relations are not publication dependencies.'},'editorialStatus':'PENDING_HUMAN_REVIEW','rightsStatus':'PENDING_HUMAN_REVIEW','outcomeStatus':'SOURCE_DERIVED_PENDING_IN_CONTEXT_REVIEW'}
  rows.append(row)
  for rev,act in enumerate(['save','submit','approve','publish']):
   req=str(uuid.uuid5(uuid.UUID('098e4969-c09c-4cb6-ae89-7e965e0c7b21'),inputhash+':'+cid+':'+act))
   c={'requestId':req,'action':act,'id':cid,'expectedRevision':rev}
   if act=='save':c['input']=inp
   if act=='approve':c['expectedDependencyKeys']=[]
   if act=='publish':c['expectedPromotionRevision']=0
   actions.append({'sequence':len(actions)+1,'actorRole':'author-editor' if act in ['save','submit'] else 'independent-reviewer-publisher','command':c,'requiredGate':'REVIEWED_INPUT_AND_REAL_SESSION' if act in ['save','submit'] else 'INDEPENDENT_CONTENT_RIGHTS_REVIEW_AND_REAL_SESSION','expectedResultRevision':rev+1})
readback=json.loads((root/sourcefiles[8]).read_text())
manifest={'format':'dsa-editorial-release-manifest-v1','status':'PREPARED_NOT_APPROVED_NOT_EXECUTABLE','scope':'450 pairs, 900 locale records, initial publication only','actorMapping':[{'role':x['role'],'uidSha256':x['uidSha256'],'grantExpiresAtMs':x['payload']['expiresAtMs'],'grantUpdateTime':x['updateTime']} for x in readback['actors']],'sourceHashes':{f:sha(root/f) for f in sorted(set(sourcefiles))},'preconditions':['CI deployment source and configuration match reviewed candidate','Actual Firebase Auth and production AppCheck for each designated actor','Fresh absence/revision read for all record IDs and public pointers; conflicts require reconciliation','Human review of content, rights, outcome and both locale meanings','Current grants enabled and unexpired','Provider qualification before claiming execution availability'],'records':rows,'actions':actions}
p=out/'manifest.json';p.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(out/'manifest.sha256').write_text(sha(p)+'  manifest.json\n')
print({'records':len(rows),'actions':len(actions),'pairs':len(index['entries']),'sha256':sha(p)})
