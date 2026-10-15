from pathlib import Path
import json,hashlib,uuid,copy
root=Path.cwd();base=root/'docs/evidence/first-production-release';old=base/'dsa-editorial-execution-v1';out=base/'dsa-editorial-execution-v2';reviewed=base/'dsa-editorial-manifest'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
canonical=lambda x:hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
assert sha(old/'manifest.json')=='383baab75a858f80e39b296b165cc4ae2a5eaf1e15f9e9571a502698cd6a235a'
assert sha(reviewed/'manifest.json')=='a1768d0519cca4c5fdd2210a05535e8f02dfcbdfeff1578ad55bc5a5fc0f371b'
for p,h in json.loads((reviewed/'source-seal.json').read_text())['files'].items():assert sha(root/p)==h,p
before=json.loads((old/'manifest.json').read_text());m=copy.deepcopy(before)
m['metadataPredecessor']={'path':str((old/'manifest.json').relative_to(root)),'sha256':sha(old/'manifest.json'),'reason':'Remove internal source paths and approver wording from public rights; retain exact provenance in record.source.'}
texts={'en':'Rights to use and publish this content have been confirmed.','vi':'Đã xác nhận quyền sử dụng và xuất bản nội dung.'}
records={};changes=[];requests=[]
for r,prior in zip(m['records'],before['records']):
 r['input']['rights']=texts[r['input']['locale']];r['inputCanonicalSha256']=canonical(r['input']);records[r['id']]=r
 changes.append({'id':r['id'],'oldInputSha256':prior['inputCanonicalSha256'],'newInputSha256':r['inputCanonicalSha256'],'changedInputFields':['rights']})
for a,prior in zip(m['actions'],before['actions']):
 c=a['command'];r=records[c['id']]
 if c['action']=='save':c['input']=copy.deepcopy(r['input'])
 c['requestId']=str(uuid.uuid5(uuid.UUID('098e4969-c09c-4cb6-ae89-7e965e0c7b21'),r['inputCanonicalSha256']+':'+r['id']+':'+c['action']))
 requests.append({'id':c['id'],'action':c['action'],'oldRequestId':prior['command']['requestId'],'newRequestId':c['requestId']})
def write(p,d):
 s=json.dumps(d,ensure_ascii=False,indent=2)+'\n'
 if p.exists():assert p.read_text()==s
 else:p.write_text(s)
write(out/'manifest.json',m)
write(out/'predecessor-mapping.json',{'reviewedManifestSha256':sha(reviewed/'manifest.json'),'metadataPredecessorSha256':sha(old/'manifest.json'),'executionManifestSha256':sha(out/'manifest.json'),'records':changes,'requests':requests,'reconciliation':'Read receipt IDs from original reviewed manifest, metadata v1 and metadata v2 before dispatch. On activity/conflict, reconcile durable state; never reset or blindly execute an initial-publication plan.','publicArtifactsChanged':False,'actorsOrGrantsChanged':False})
(out/'manifest.sha256').write_text(sha(out/'manifest.json')+'  manifest.json\n')
print(sha(out/'manifest.json'))
