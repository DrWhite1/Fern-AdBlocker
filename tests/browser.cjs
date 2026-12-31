const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const extension=path.resolve(__dirname,'../Fern2');
(async()=>{
  const context=await chromium.launchPersistentContext('',{
    channel:'chromium',headless:true,
    args:['--disable-extensions-except='+extension,'--load-extension='+extension]
  });
  try {
    const worker=context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    const base=worker.url().replace(/worker\.js$/,'');
    const test=domain=>worker.evaluate(async domain=>{
      const result=await chrome.declarativeNetRequest.testMatchOutcome({
        url:'https://'+domain+'/sample.js',initiator:'https://news.example.com',type:'script'
      });
      return result.matchedRules.map(r=>r.rulesetId);
    },domain);
    assert.deepEqual(await test('ad.doubleclick.net'),['ads']);
    assert.deepEqual(await test('google-analytics.com'),['tracking']);
    assert.deepEqual(await test('notdoubleclick.net'),[]);
    const page=await context.newPage();
    await page.goto(base+'options.html');
    await page.locator('#custom').fill('bücher.example');
    await page.locator('#allowed').fill('news.example.org');
    await page.locator('#save').click();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Saved (+1 / −0)'));
    assert.equal(await page.locator('#custom').inputValue(),'xn--bcher-kva.example');
    assert.equal((await test('xn--bcher-kva.example')).length,1);
    const download=page.waitForEvent('download');
    await page.locator('#exportCustom').click();
    assert.equal((await download).suggestedFilename(),'fern-custom.txt');
    await page.screenshot({path:'screens/options.png',fullPage:true});
    await page.goto(base+'popup.html');
    const samples={consent:'cdn.cookielaw.org',experiments:'cdn.optimizely.com',
      email:'mailtrack.io',chat:'widget.intercom.io',social:'connect.facebook.net',
      telemetry:'vortex.data.microsoft.com',affiliate:'www.awin1.com'};
    for(const domain of Object.values(samples)) assert.deepEqual(await test(domain),[]);
    await page.locator('#strict').check();
    await page.getByText(/7 of 7 enabled/).waitFor();
    for(const [id,domain] of Object.entries(samples)) assert.deepEqual(await test(domain),[id]);
    assert.deepEqual(await test('notcookielaw.org'),[]);
    const check=details=>worker.evaluate(async d=>(await chrome.declarativeNetRequest.testMatchOutcome(d)).matchedRules,details);
    const probe={url:'https://cdn.cookielaw.org/test',initiator:'https://news.example.com',type:'xmlhttprequest'};
    assert.equal((await check(probe)).length,1);
    assert.deepEqual(await check({...probe,initiator:'https://www.cookielaw.org'}),[]);
    assert.deepEqual(await check({...probe,type:'main_frame'}),[]);
    await page.locator('summary').click();
    await page.locator('#chat').uncheck();
    await page.getByText(/6 of 7 enabled/).waitFor();
    await page.goto('about:blank');
    await page.goto(base+'popup.html');
    await page.getByText(/6 of 7 enabled/).waitFor();
    assert.equal(await page.locator('#chat').isChecked(),false);
    assert(await page.locator('#strict').evaluate(el=>el.indeterminate));
    await page.locator('summary').click();
    assert.deepEqual(await test(samples.chat),[]);
    assert.deepEqual(await test(samples.telemetry),['telemetry']);
    await page.locator('summary').click();
    await page.locator('#strict').check();
    await page.getByText(/7 of 7 enabled/).waitFor();
    await page.locator('#check').click();
    await page.getByText(/ads blocked.*tracking blocked.*control allowed.*affiliate blocked/).waitFor();
    await page.locator('body').screenshot({path:'screens/popup.png'});
    await page.route('https://news.example.com/**',r=>r.fulfill({
      contentType:'text/html',body:'<div class="ad-slot">Ad</div><main>Story</main>'}));
    await page.goto('https://news.example.com/');
    await page.locator('.ad-slot').waitFor({state:'hidden'});
    assert(await page.locator('main').isVisible());
    const send=type=>worker.evaluate(async type=>{
      const tab=(await chrome.tabs.query({})).find(t=>t.active);
      return chrome.tabs.sendMessage(tab.id,{type},{frameId:0});
    },type);
    await worker.evaluate(()=>chrome.storage.local.set({'noCosmetic:news.example.com':true}));
    await send('cosmeticChanged');
    await page.locator('.ad-slot').waitFor({state:'visible'});
    await worker.evaluate(()=>chrome.storage.local.remove('noCosmetic:news.example.com'));
    await send('cosmeticChanged');
    await page.locator('.ad-slot').waitFor({state:'hidden'});
    await send('pick');
    const box=await page.locator('main').boundingBox();
    await page.mouse.click(box.x+5,box.y+5);
    await page.locator('main').waitFor({state:'hidden'});
    console.log('Chromium rules, options, popup and cosmetics passed');
  } finally {await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
