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
    await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Saved.'));
    assert.equal(await page.locator('#custom').inputValue(),'xn--bcher-kva.example');
    assert.equal((await test('xn--bcher-kva.example')).length,1);
    const download=page.waitForEvent('download');
    await page.locator('#exportCustom').click();
    assert.equal((await download).suggestedFilename(),'fern-custom.txt');
    await page.screenshot({path:'screens/options.png',fullPage:true});
    await page.goto(base+'popup.html');
    await page.locator('#check').click();
    await page.getByText(/ads blocked.*tracking blocked.*control allowed/).waitFor();
    await page.locator('body').screenshot({path:'screens/popup.png'});
    await page.route('https://news.example.com/**',r=>r.fulfill({
      contentType:'text/html',body:'<div class="ad-slot">Ad</div><main>Story</main>'}));
    await page.goto('https://news.example.com/');
    await page.locator('.ad-slot').waitFor({state:'hidden'});
    assert(await page.locator('main').isVisible());
    console.log('Chromium rules, options, popup and cosmetics passed');
  } finally {await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
