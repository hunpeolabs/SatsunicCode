from pathlib import Path
import json,hashlib,collections,re,shutil
root=Path.cwd();base=root/'docs/evidence/first-production-release/dsa-editorial-manifest';pages=base/'problems';pages.mkdir(exist_ok=True)
m=json.loads((base/'manifest.json').read_text());aa=json.loads((root/'functions/src/execution/public-artifacts.generated.json').read_text())['artifacts'];aa=[a for a in aa if a['revision'] in {r['input']['binding']['revision'] for r in m['records']}];byrev={a['revision']:a for a in aa};records=collections.defaultdict(dict)
for r in m['records']:records[r['input']['binding']['revision']][r['input']['locale']]=r
normalized=lambda s:re.sub(r'\s+',' ',s).strip().casefold()
duplicates={}
for field in ['title','statement']:
 for locale in ['en','vi']:
  grouped=collections.defaultdict(list)
  for a in aa:grouped[normalized(a[field][locale])].append(a['slug'])
  duplicates[(field,locale)]={slug:slugs for slugs in grouped.values() if len(slugs)>1 for slug in slugs}
issues=[];table=[]
def block(value,lang='json'):return '\n```'+lang+'\n'+(value if isinstance(value,str) else json.dumps(value,ensure_ascii=False,indent=2))+'\n```\n'
for a in aa:
 flags=[]
 for locale in ['en','vi']:
  if a['title'][locale]!=a['title'][locale].strip():flags.append({'code':'SOURCE_TITLE_WHITESPACE_NORMALIZED','locale':locale,'severity':'INFO','detail':'Editorial title follows existing trim schema; backend compares trimmed descriptor while preserving original artifact/hash. Cycle2 full planner simulation passed.'})
  for field in ['title','statement']:
   peers=duplicates[(field,locale)].get(a['slug'])
   if peers:flags.append({'code':'DUPLICATE_'+field.upper(),'locale':locale,'severity':'REVIEW','peers':peers})
 seen={}
 if a['interface']=='json-solve-v1':
  for i,e in enumerate(a['examples']):
   key=json.dumps(e['input'],sort_keys=True);result=json.dumps(e['output'],sort_keys=True)
   if key in seen and seen[key]!=result:flags.append({'code':'CONFLICTING_EXAMPLE_OUTPUT','severity':'BLOCKING','example':i})
   seen[key]=result
 if any(not a[field][locale].strip() for field in ['statement','constraints','solution'] for locale in ['en','vi']):flags.append({'code':'MISSING_LOCALIZED_BODY','severity':'BLOCKING'})
 if a['title']['vi']==a['title']['en']:flags.append({'code':'IDENTICAL_LOCALIZED_TITLE','severity':'REVIEW'})
 rows=records[a['revision']];source=rows['en']['source'];issue={'slug':a['slug'],'revision':a['revision'],'flags':flags,'rights':'PENDING_HUMAN_REVIEW','semanticCorrectness':'NOT_VERIFIED','localeEquivalence':'NOT_VERIFIED','inContextReview':'NOT_RUN'};issues.append(issue)
 text=f"# {a['revision']} — {a['title']['en'].strip()}\n\n**Chờ duyệt / Review pending.** Hồ sơ này không phải phê duyệt xuất bản.\n\n"
 text+=f"- Slug: `{a['slug']}`\n- Interface: `{a['interface']}`; difficulty: {a['difficulty']}; topic: {a['topic']}\n- Source: `{source['path']}`\n- Source SHA-256: `{source['sha256']}`\n- Registered artifact hash: `{source['artifactHash']}`\n- Authorship marker: `{source['authorship']}`\n- Input hashes: EN `{rows['en']['inputCanonicalSha256']}`, VI `{rows['vi']['inputCanonicalSha256']}`\n\n"
 text+='## Điểm cần xem / Flags\n\n'+('\n'.join('- '+json.dumps(f,ensure_ascii=False) for f in flags) if flags else '- Không thấy lỗi qua các kiểm tra cấu trúc giới hạn. Chưa xác minh tính đúng của thuật toán hoặc bản dịch.')+'\n\n'
 text+='## Nội dung EN / VI\n\n'
 for l in ['en','vi']:
  r=rows[l];text+='### '+l.upper()+'\n\n'
  for label,value in [('Source title',a['title'][l]),('Proposed title',r['input']['title']),('Statement',a['statement'][l]),('Constraints',a['constraints'][l]),('Proposed outcome',r['input']['outcome']),('Proposed provenance / rights draft',r['input']['rights']),('Solution for reviewer',a['solution'][l])]:text+='**'+label+'**\n\n'+value+'\n\n'
  text+='**Hints**\n\n'+'\n'.join('- '+h[l] for h in a['hints'])+'\n\n'
 text+='## Ví dụ / Examples\n'+block(a['examples'])
 text+='## Starter và hợp đồng / Starter agreement\n\n'
 text+='Kiểm tra dưới đây không thay thế chạy lời giải thật: đối chiếu tên hàm, kiểu dữ liệu, yêu cầu sửa tại chỗ, kết quả trả về và giới hạn cho từng ngôn ngữ.\n\n'
 if a['interface']=='js-semantics-v1':text+='Native contract:\n'+block({k:a[k] for k in ['entrypoint','harness','resources']})
 else:text+='JSON solve contract; compare each starter with `{values}`/other input fields described above. Source language membership is registry-validated; algorithm/example correctness remains pending.\n'
 for lang,starter in a['starters'].items():text+='### '+lang+'\n'+block(starter,lang)
 text+='## Diff so với bản đang đăng / Publication delta\n\nCandidate is an initial publication, not an overwrite. Last catalog-wide readback was empty; fresh preflight must confirm the exact record IDs and pointer state. No fabricated production body diff is supplied. If content already exists, stop and create a real version diff before proceeding.\n\n'
 text+='## Phụ thuộc / Dependencies\n\n`relatedIds=[]`, `expectedDependencyKeys=[]`. No required Studio publication links occur in this standalone source artifact. Topic/prerequisite relationships are not silently converted into publication dependencies.\n\n'
 text+='## Quyết định của người duyệt / Human review\n\n- [ ] Verify provenance and permission to publish; a source comment or draft marker is not rights clearance.\n- [ ] EN/VI express the same inputs, outputs, edge cases and constraints.\n- [ ] Examples and solution agree; check empty, boundary, mutation and error behavior.\n- [ ] Every starter matches the published interface; verify runnable solutions through the qualified runner.\n- [ ] Outcome is useful, concise and accurate; review actual desktop/mobile presentation.\n- [ ] Resolve flags; then independently approve in the authenticated Studio flow.\n\nReview status: PENDING. Reviewer decision, evidence and timestamp: not recorded.\n'
 name=a['revision']+'.md';(pages/name).write_text(text)
 table.append(f"| [{a['revision']}](problems/{name}) | {a['slug']} | {len(flags)} | Pending |")
counts=collections.Counter(f['code'] for x in issues for f in x['flags'])
summary={'format':'dsa-editorial-content-review-v1','scope':{'pairs':450,'localeInputs':900,'commands':3600,'packets':len(issues)},'manifestSha256':hashlib.sha256((base/'manifest.json').read_bytes()).hexdigest(),'automatedFlags':dict(counts),'rightsPending':450,'semanticCorrectness':'NOT_VERIFIED','inContextProductLanguage':'NOT_RUN','productionPublication':'NOT_RUN','rows':issues}
(base/'content-review.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
(base/'REVIEW-INDEX.md').write_text('# DSA — 450 hồ sơ duyệt bài\n\nĐủ 450 bài, không chỉ mẫu. Mỗi hồ sơ có nguồn/hash, EN/VI, ví dụ, giới hạn, lời giải, starter, phụ thuộc, thay đổi dự kiến và checklist duyệt. Không có bài nào tự được đánh dấu duyệt.\n\nAutomated checks: '+json.dumps(dict(counts))+'\n\nAll 450 artifacts retain INDEPENDENT_DRAFT_REVIEW_REQUIRED. Rights clearance, bilingual semantic equivalence, full example/solution correctness and in-context product review are pending. No third-party permission is inferred from filenames or comments.\n\n| Bài | Slug | Flags | Review |\n| --- | --- | --- | --- |\n'+'\n'.join(table)+'\n')
shutil.copyfile('/private/tmp/feedcode-publication-handler-check/manifest-results.json',base/'validation-cycle1.json')
print({'packets':len(issues),'flags':dict(counts)})
