async (page) => {
  const context = await page.context().browser().newContext({viewport:{width:1440,height:900}});
  await context.addInitScript(()=>{localStorage.setItem('satsuniccode.locale','en');localStorage.setItem('satsuniccode.theme','light');});
  const p = await context.newPage();
  const pub={id:'fixture-roadmap',revision:1,publishedAtMs:1,input:{kind:'roadmap',title:'Published AI fixture',slug:'ai-engineer',track:'ai-engineer',locale:'en',outcome:'Follow the published steps',body:'Browser-only published roadmap fixture.',rights:'Local synthetic fixture',relatedIds:[],difficulty:'beginner',examples:[],constraints:'',starters:[],nodes:[{id:'first-step',title:'First published step',outcome:'Learn the first concept',prerequisites:[],contentIds:['fixture-lesson'],optional:false}]},dependencies:[{id:'fixture-lesson',revision:1,key:'fixture-lesson--1',title:'Fixture lesson'}]};
  await p.route('**/src/studio/PublicContent.tsx*',async route=>{
    const response=await route.fetch();const source=await response.text();
    if(!source.includes('getDocFromServer('))throw Error('publication fixture boundary mismatch');
    const revised=source.replaceAll('getDocFromServer(', '__readFixture(')+`\nasync function __readFixture(ref) { if (ref.path.startsWith('publicStudioContent/')) { const mode=new URLSearchParams(location.search).get('fixture'); if(mode==='error') throw new Error('Local synthetic read failure'); return {exists:()=>mode==='published',data:()=>(${JSON.stringify(pub)})}; } return getDocFromServer(ref); }`;
    await route.fulfill({response,body:revised});
  });
  const checks=[];
  await p.goto('http://127.0.0.1:5173/roadmaps/ai-engineer?lang=en&fixture=published');
  await p.getByRole('heading',{name:'Published AI fixture',exact:true}).waitFor();
  if(await p.locator('main svg[viewBox="0 0 128 128"]').count())throw Error('published roadmap masked');
  checks.push('valid published roadmap takes precedence over ComingSoon fallback');
  await p.goto('http://127.0.0.1:5173/roadmaps/ai-engineer?lang=en&fixture=missing');
  await p.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();checks.push('missing publication uses known-track ComingSoon fallback');
  await p.goto('http://127.0.0.1:5173/roadmaps/ai-engineer?lang=en&fixture=error');
  await p.getByRole('heading',{name:'Content could not be loaded',exact:true}).waitFor();
  if(await p.locator('main svg[viewBox="0 0 128 128"]').count())throw Error('load error masked');
  await p.getByRole('button',{name:'Retry',exact:true}).waitFor();checks.push('publication failure preserves error and Retry without ComingSoon');
  await context.close();
  return {status:'PASSED',checks,evidence:'Browser-only getDocFromServer fixture at PublicContent boundary; parser/render/router remain actual implementation. No Firestore write or production availability claim.'};
}
