async (page) => {
  const results = [];
  const check = (condition, label) => { if (!condition) throw new Error(label); results.push(label); };
  for (const locale of ['en','vi']) {
    for (const theme of ['light','dark']) {
      for (const size of [{width:1440,height:900},{width:390,height:844}]) {
        await page.setViewportSize(size);
        await page.goto('http://127.0.0.1:5173/interview-board');
        await page.evaluate(({locale,theme}) => { localStorage.setItem('satsuniccode.locale',locale); localStorage.setItem('satsuniccode.theme',theme); }, {locale,theme});
        await page.reload();
        const heading = page.locator('main h1');
        await heading.waitFor();
        check(await heading.textContent() === (locale === 'en' ? 'Coming soon...' : 'Sắp ra mắt...'), `${locale}/${theme}/${size.width}: heading`);
        check(await page.locator('main svg[aria-hidden="true"]').count() === 1, `${locale}/${theme}/${size.width}: decorative robot`);
        check(await page.locator('header a[href="/practice"],footer a[href="/practice"]').count() === 0, `${locale}/${theme}/${size.width}: Practice absent`);
        check(await page.locator('main a').count() === 0, `${locale}/${theme}/${size.width}: no sign-in CTA`);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${locale}/${theme}/${size.width}: no horizontal overflow`);
        await page.screenshot({path:`output/playwright/interview-coming-soon-v1-${locale}-${theme}-${size.width}.png`});
        if (size.width === 390) {
          await page.locator('.menu-toggle').click();
          check(await page.locator('#mobile-nav a[href="/interview-board"]').isVisible(), `${locale}/${theme}: mobile Interviews present`);
          await page.keyboard.press('Escape');
          check(await page.locator('.menu-toggle').evaluate(el => el === document.activeElement), `${locale}/${theme}: Escape restores focus`);
        }
      }
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '200% text: no horizontal overflow');
  await page.screenshot({path:'output/playwright/interview-coming-soon-v1-zoom.png'});
  await page.evaluate(() => document.documentElement.style.fontSize = '');
  await page.goto('http://127.0.0.1:5173/practice/contains-duplicate');
  await page.locator('.reference-body h1').waitFor();
  check(true,'direct Practice challenge remains available');
  await page.goto('http://127.0.0.1:5173/practice');
  await page.locator('main h1').waitFor();
  check(!/Coming soon/.test(await page.locator('main').textContent()),'direct Practice catalog remains available');
  await page.goto('http://127.0.0.1:5173/interview-board');
  await page.locator('main h1').waitFor();
  return {status:'PASSED',checks:results};
}
