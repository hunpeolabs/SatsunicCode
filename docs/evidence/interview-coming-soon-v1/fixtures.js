async (page) => {
  const context = await page.context().browser().newContext({viewport:{width:1440,height:900}});
  const p = await context.newPage();
  await p.route('**/src/session.tsx*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const revised = source.replace('return useContext(Session);', 'return {uid: "local-review-fixture", isAnonymous: false, displayName: "Preview", photoURL: null, providerData: []};');
    if (revised === source) throw new Error('session fixture did not match');
    await route.fulfill({response,body:revised});
  });
  await p.route('**/src/studio/PublicSiteConfig.tsx*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const revised = source.replace('export function usePublicSiteConfig(', 'function unusedPublicSiteConfig(') + '\nexport function usePublicSiteConfig() { return {navigation:[{path:"/roadmaps",label:{en:"Roadmaps",vi:"Lộ trình"}},{path:"/practice",label:{en:"Practice",vi:"Luyện tập"}},{path:"/interview-board",label:{en:"Interviews",vi:"Phỏng vấn"}}]}; }';
    if (!source.includes('export function usePublicSiteConfig(')) throw new Error('config fixture did not match');
    await route.fulfill({response,body:revised});
  });
  await p.route('**/127.0.0.1:5001/**', route => route.fulfill({status:403,contentType:'application/json',body:'{"error":{"status":"PERMISSION_DENIED","message":"Local browser fixture"}}'}));
  await p.goto('http://127.0.0.1:5173/interview-board');
  await p.getByRole('heading',{name:'Coming soon...',exact:true}).waitFor();
  if (await p.locator('.account-trigger').count() !== 1) throw new Error('signed-in UI fixture not active');
  if (await p.locator('header a[href="/practice"],footer a[href="/practice"]').count()) throw new Error('configured Practice leaked');
  if (await p.locator('.primary-nav a[href="/roadmaps"]').count() !== 1) throw new Error('configured Roadmaps absent');
  await p.screenshot({path:'output/playwright/interview-coming-soon-v1-signed-in-config-desktop.png'});
  await p.setViewportSize({width:390,height:844});
  await p.locator('.menu-toggle').click();
  await p.locator('#mobile-nav a[href="/interview-board"]').waitFor();
  if (await p.locator('#mobile-nav a[href="/practice"]').count()) throw new Error('mobile configured Practice leaked');
  await p.screenshot({path:'output/playwright/interview-coming-soon-v1-signed-in-config-mobile.png'});
  const result = {status:'PASSED',evidence:'Browser-only synthetic signed-in session and configured navigation; no real OAuth or provider acceptance claim',checks:['signed-in placeholder','configured desktop filter','configured mobile filter','footer absence','other configured links preserved']};
  await context.close();
  return result;
}
