from pathlib import Path
import json, hashlib, uuid, copy
root=Path.cwd(); old=root/'docs/evidence/first-production-release/dsa-editorial-manifest'; out=root/'docs/evidence/first-production-release/dsa-editorial-execution-v1'
ap=root/'docs/evidence/vercel-firebase-dsa-release-v1/editorial-content-rights-approval.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
canonical=lambda x:hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
a=json.loads(ap.read_text()); assert sha(old/'manifest.json')==a['approvedManifestSha256']=='a1768d0519cca4c5fdd2210a05535e8f02dfcbdfeff1578ad55bc5a5fc0f371b'
assert sha(old/'source-seal.json')==a['approvedSourceSealSha256']
seal=json.loads((old/'source-seal.json').read_text())
for p,h in seal['files'].items():assert sha(root/p)==h,p
before=json.loads((old/'manifest.json').read_text()); m=copy.deepcopy(before)
m['status']='HUMAN_CONTENT_RIGHTS_APPROVED_TECHNICAL_AND_SESSION_GATES_PENDING'
m['reviewedPredecessor']={'path':str((old/'manifest.json').relative_to(root)),'sha256':sha(old/'manifest.json'),'sourceSealSha256':sha(old/'source-seal.json')}
m['humanApproval']={'path':str(ap.relative_to(root)),'sha256':sha(ap),'questionId':a['questionId'],'userMessageId':'01a13c07-a7ef-7c41-b126-1c7a3320de95','scope':'Content and rights approval only; not Studio approval receipts, production publication, or technical acceptance'}
m['preconditions']=[x for x in m['preconditions'] if x!='Human review of content, rights, outcome and both locale meanings']+['Human content/rights approval recorded for exact predecessor; designated actors must still perform genuine authenticated editorial actions','Reserve original IDs and reconcile all existing receipts/version state before dispatch; no assumption that prior candidate was unused']
record_map={}; transition=[]
for row,prior in zip(m['records'],before['records']):
 path=row['source']['path'];locale=row['input']['locale']
 row['input']['rights']=('Source: '+path+'. Independently authored draft; rights for publication confirmed by the human approver.' if locale=='en' else 'Nguồn: '+path+'. Bản thảo tự biên soạn; người phụ trách đã xác nhận quyền sử dụng để xuất bản.')
 row['inputCanonicalSha256']=canonical(row['input'])
 row['editorialStatus']='HUMAN_APPROVED_TECHNICAL_GATES_PENDING';row['rightsStatus']='HUMAN_APPROVED_FOR_PUBLICATION';row['outcomeStatus']='HUMAN_APPROVED_SOURCE_DERIVED'
 record_map[row['id']]=row
 transition.append({'id':row['id'],'oldInputSha256':prior['inputCanonicalSha256'],'newInputSha256':row['inputCanonicalSha256'],'changedInputFields':['rights']})
requests=[]
for action,prior in zip(m['actions'],before['actions']):
 c=action['command'];r=record_map[c['id']]
 if c['action']=='save':c['input']=copy.deepcopy(r['input'])
 c['requestId']=str(uuid.uuid5(uuid.UUID('098e4969-c09c-4cb6-ae89-7e965e0c7b21'),r['inputCanonicalSha256']+':'+r['id']+':'+c['action']))
 requests.append({'id':c['id'],'action':c['action'],'oldRequestId':prior['command']['requestId'],'newRequestId':c['requestId'],'reason':'Existing UUID protocol binds every action in a record lifecycle to its canonical reviewed input hash; rights changed for this record.'})
 if c['action'] in ['save','submit']:action['requiredGate']='TECHNICAL_GATES_REAL_AUTHOR_SESSION_AND_CURRENT_GRANT'
 else:action['requiredGate']='TECHNICAL_GATES_REAL_INDEPENDENT_REVIEWER_SESSION_AND_CURRENT_GRANT'
def write_once(p,data):
 raw=json.dumps(data,ensure_ascii=False,indent=2)+'\n'
 if p.exists():assert p.read_text()==raw,'Refusing to overwrite different successor bytes: '+str(p)
 else:p.write_text(raw)
write_once(out/'manifest.json',m)
write_once(out/'predecessor-mapping.json',{'reviewedManifestSha256':sha(old/'manifest.json'),'executionManifestSha256':sha(out/'manifest.json'),'approvalSha256':sha(ap),'sourceSealSha256':sha(old/'source-seal.json'),'contentArtifactsChanged':False,'sourceHashesChanged':False,'actorMappingChanged':False,'grantDurationChanged':False,'idsOrExpectedRevisionsChanged':False,'inputFieldsChanged':['rights'],'records':transition,'requests':requests,'reconciliation':'Before any dispatch, read original and successor receipts and existing records/pointers. Stop on original activity or divergent versions; do not replay new UUIDs against unknown prior state.'})
(out/'manifest.sha256').write_text(sha(out/'manifest.json')+'  manifest.json\n')
print(json.dumps({'records':len(m['records']),'actions':len(m['actions']),'changedRequests':sum(r['oldRequestId']!=r['newRequestId'] for r in requests),'sha256':sha(out/'manifest.json')}))
