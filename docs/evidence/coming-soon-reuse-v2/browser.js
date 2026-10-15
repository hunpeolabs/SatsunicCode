async (page) => {
  const checks = [];
  const ok = (condition, label) => { if (!condition) throw new Error(label); checks.push(label); };
  const robot = () => page.locator('main svg[viewBox="0 0 128 128"]');
  const placeholder = () => page.locator('main section').filter({has:page.locator(':scope > svg[viewBox="0 0 128 128"]')});
  const go = async path => { await page.goto('http://127.0.0.1:5173'+path); };
  await go('/interview-board');
  await page.evaluate(() => { localStorage.setItem('satsuniccode.locale','en'); localStorage.setItem('satsuniccode.theme','light'); });
  await page.reload();
  await page.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();
  ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===128,'Interviews default robot remains 128px');
  for (const slug of ['ai-engineer','cybersecurity','web-developer','mobile-developer','game-developer']) {
    await go('/roadmaps/'+slug);
    await page.locator('main h2').filter({hasText:'Coming soon...'}).waitFor();
    ok(await page.locator('main h1').count()===1,`${slug}: track heading retained`);
    ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===80,`${slug}: compact robot`);
    ok(await page.locator('main .notice').count()===0,`${slug}: redundant WIP removed`);
  }
  await page.screenshot({path:'output/playwright/reuse-v2-roadmap.png'});
  await go('/roadmaps/not-a-track-v2');
  await page.getByRole('heading',{name:'Roadmap not found',exact:true}).waitFor();
  ok(await robot().count()===0,'invalid roadmap stays not-found');
  await go('/roadmaps/dsa');
  await page.locator('.dsa-roadmap').waitFor();
  ok(await robot().count()===0,'DSA roadmap remains functional content');
  await go('/projects');
  await page.locator('.ab-roadmap, .ab-page, .ab-builder, .ab-layout, .ab-toolbar').first().waitFor();
  ok(await robot().count()===0,'AI Builder remains content');
  await go('/practice');
  await page.locator('.practice-sidebar').waitFor();
  for (let i=1;i<=5;i++) {
    await page.locator('.practice-sidebar button').nth(i).click();
    await page.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();
    ok(await page.locator('.practice-filters').count()===0,`discipline ${i}: unused filters hidden`);
    ok(await page.locator('.practice-readiness').count()===0,`discipline ${i}: no duplicate status`);
    ok(await page.locator('main h1').count()===1,`discipline ${i}: identity retained`);
    ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===80,`discipline ${i}: compact robot`);
  }
  await page.screenshot({path:'output/playwright/reuse-v2-catalog.png'});
  await page.locator('.practice-sidebar button').nth(0).click();
  ok(await page.locator('.practice-filters').count()===1 && await robot().count()===0,'return to DSA restores filters/content');
  await page.locator('.practice-filters input').fill('no-match-review-v2-937');
  ok((await page.locator('.empty').allTextContents()).every(x=>x.includes('No challenges match')),'DSA search preserves true no-results');
  ok(await robot().count()===0,'DSA no-results is not coming-soon');
  await go('/practice/peak-requests');
  await page.locator('.workspace-tabs [role=tab]').first().waitFor();
  for (const i of [1,3]) {
    await page.locator('.workspace-tabs [role=tab]').nth(i).click();
    await page.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();
    ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===80,`Peak Requests tab ${i}: compact`);
    ok(await page.locator('.editor-pane').count()===1,`Peak Requests tab ${i}: editor retained`);
  }
  await page.screenshot({path:'output/playwright/reuse-v2-peak-tab.png'});
  await page.locator('.workspace-tabs [role=tab]').nth(2).click();
  ok((await page.locator('main').textContent()).includes('Sign in to view stored submissions.'),'Peak Requests real submission login preserved');
  ok(await robot().count()===0,'Peak Requests submissions not masked');
  await page.locator('.workspace-tabs [role=tab]').nth(0).click();
  ok(await page.locator('main h1').count()===1 && await robot().count()===0,'Peak Requests question retained');
  await go('/practice/two-sum');
  await page.locator('.workspace-tabs [role=tab]').first().waitFor();
  for (const i of [1,2]) {
    await page.locator('.workspace-tabs [role=tab]').nth(i).click();
    await page.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();
    ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===80,`reference tab ${i}: compact`);
  }
  await page.locator('.workspace-tabs [role=tab]').nth(0).click();
  ok(await page.locator('main h1').count()===1 && await robot().count()===0,'reference source question retained');
  await go('/practice/contains-duplicate');
  await page.locator('.workspace-tabs [role=tab]').first().waitFor();
  await page.locator('.workspace-tabs [role=tab]').nth(1).click();
  ok((await page.locator('main').textContent()).includes('Expected O(n) time'),'authored Contains Duplicate solution retained');
  ok(await robot().count()===0,'authored solution not masked');
  await page.locator('.workspace-tabs [role=tab]').nth(2).click();
  ok((await page.locator('main').textContent()).includes('Sign in to view stored submissions.'),'authored submission login retained');
  for (const locale of ['en','vi']) for (const theme of ['light','dark']) for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    await go('/practice/two-sum');
    await page.evaluate(({locale,theme})=> { localStorage.setItem('satsuniccode.locale',locale); localStorage.setItem('satsuniccode.theme',theme); },{locale,theme});
    await page.reload();
    await page.locator('.workspace-tabs [role=tab]').first().waitFor();
    await page.locator('.workspace-tabs [role=tab]').nth(1).click();
    // Narrow reference workspaces show the question pane by default; this is its tab body.
    const status=locale==='en'?'Coming soon...':'Sắp ra mắt...';
    await page.getByRole('heading',{name:status,exact:true}).waitFor();
    ok(await robot().evaluate(el=>el.getBoundingClientRect().width)===80,`${locale}/${theme}/${width}: 80px panel`);
    ok(await page.getByRole('heading',{name:status,exact:true}).evaluate(el=>getComputedStyle(el).marginTop)==='0px',`${locale}/${theme}/${width}: compact heading margin`);
    ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${locale}/${theme}/${width}: no page overflow`);
    if(width===390) {
      await page.locator('.workspace-tabs [role=tab]').nth(1).focus();
      await page.keyboard.press('ArrowRight');
      ok(await page.locator('.workspace-tabs [role=tab]').nth(2).getAttribute('aria-selected')==='true',`${locale}/${theme}: reference keyboard tabs preserved`);
    }
    await page.screenshot({path:`output/playwright/reuse-v2-tab-${locale}-${theme}-${width}.png`});
  }
  for (const shape of ['roadmap','catalog','peak']) {
    await go(shape==='roadmap'?'/roadmaps/ai-engineer':shape==='catalog'?'/practice':'/practice/peak-requests');
    if(shape==='catalog') {await page.locator('.practice-sidebar').waitFor();await page.locator('.practice-sidebar button').nth(1).click();}
    if(shape==='peak') {await page.locator('.workspace-tabs [role=tab]').first().waitFor();await page.locator('.workspace-tabs [role=tab]').nth(1).click();}
    await page.getByRole('heading',{name:'Sắp ra mắt...',exact:true}).waitFor();
    ok(await robot().evaluate(el=>el.getBoundingClientRect().right<=innerWidth),`${shape}: narrow Vietnamese dark panel fits`);
    await page.screenshot({path:`output/playwright/reuse-v2-${shape}-vi-dark-390.png`});
  }
  await go('/practice/two-sum');await page.locator('.workspace-tabs [role=tab]').first().waitFor();await page.locator('.workspace-tabs [role=tab]').nth(1).click();
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'panel 200% text no page overflow');
  await page.screenshot({path:'output/playwright/reuse-v2-zoom.png'});
  await page.evaluate(()=>document.documentElement.style.fontSize='');
  await page.addScriptTag({path:'/Users/hunpeo97/Desktop/Workspace/Coder/SatsunicCode/node_modules/axe-core/axe.min.js'});
  const axe = await page.evaluate(async()=>{ const r=await window.axe.run({include:['.reference-body']},{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),passes:r.passes.length}; });
  ok(axe.violations.length===0,'changed reference panel axe zero violations');
  return {status:'PASSED',checks,axe};
}
