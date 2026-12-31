const assert=require('node:assert/strict'), fs=require('fs');
const m=JSON.parse(fs.readFileSync('manifest.json'));
Object.values(m.icons).forEach(f=>assert(fs.existsSync(f)));
Object.assign(global,require(process.cwd()+'/lists.js'));
const ids=new Set([1,2]);
const sets=new Set(),rules=[],elements={};
for(const {id,path,enabled} of m.declarative_net_request.rule_resources){
 if(enabled) sets.add(id);
 const rs=JSON.parse(fs.readFileSync(path));
 assert.equal(new Set(rs.map(r=>r.id)).size,rs.length);
 for(const row of rs){assert(!ids.has(row.id));ids.add(row.id)}
 assert(rs.every(r=>r.action.type==='block'));
 assert(rs[0].condition.requestDomains.every(d=>/^[a-z0-9.-]+$/.test(d)));
}
for(const file of ['popup.html','options.html']) for(const [,id] of fs.readFileSync(file,'utf8').matchAll(/id="(\w+)"/g))elements[id]={};
global.window={addEventListener(){},close(){}};
global.document={body:{},getElementById:id=>elements[id]};
let listener,reloads=0;
const local={};global.chrome={storage:{local:{get:async()=>local,set:async obj=>Object.assign(local,obj),remove:async k=>delete local[k]}},runtime:{getManifest:()=>m,getURL:p=>'chrome-extension://fern/'+p,
 sendMessage:msg=>new Promise(resolve=>listener(msg,{url:'chrome-extension://fern/popup.html'},resolve)),
 onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn}}},tabs:{get:async()=>({url:'https://news.example.com'}),query:async()=>[{id:7,url:'https://news.example.com'}],reload:async id=>{assert.equal(id,7);reloads++}},declarativeNetRequest:{
getMatchedRules:async()=>({rulesMatchedInfo:[1,100,1000,2].map(ruleId=>({rule:{ruleId},timeStamp:Date.now()}))}),getEnabledRulesets:async()=>[...sets],getDynamicRules:async()=>rules,
updateEnabledRulesets:async opt=>{
  opt.disableRulesetIds?.forEach(id=>sets.delete(id));
  opt.enableRulesetIds?.forEach(id=>sets.add(id));
},
updateDynamicRules:async({removeRuleIds,addRules})=>rules.splice(0,rules.length,...rules.filter(r=>!removeRuleIds.includes(r.id)),...addRules)
}};
require(process.cwd()+'/worker.js');
require(process.cwd()+'/popup.js');
const hide=host=>new Promise(resolve=>listener({type:'pageSettings'},{frameId:0,tab:{},url:'https://'+host},settings=>resolve(settings.hideAds)));
setImmediate(async()=>{
 const {pause,allowed,custom,save,ads,status}=elements;
 assert.match(elements.count.textContent,/^3 block matches/);
 assert.equal(await hide('news.example.com'),true);
 assert.equal(elements.host.textContent,'news.example.com');
 assert.equal(elements.cosmetic.checked,true);
 elements.cosmetic.checked=false;
 await elements.cosmetic.onchange();
 assert.equal(await hide('news.example.com'),false);
 assert.equal(await hide('other.example.com'),true);
 elements.cosmetic.checked=true;
 await elements.cosmetic.onchange();
 assert.equal(await hide('news.example.com'),true);
 assert.deepEqual([...sets],['ads','tracking']);
 elements.strict.checked=true;
 await elements.strict.onchange();
 assert.equal(sets.size,9);
 elements.chat.checked=false;
 await elements.chat.onchange();
 assert.equal(elements.strict.indeterminate,true);
 assert.equal(sets.has('chat'),false);
 assert.equal(local.filterChoices.chat,false);
 sets.clear();
 delete require.cache[require.resolve(process.cwd()+'/worker.js')];
 require(process.cwd()+'/worker.js');
 const restored=await chrome.runtime.sendMessage({type:'filters'});
 assert.equal(restored.sets.length,8);
 assert(!sets.has('chat'));
 elements.strict.checked=false;
 await elements.strict.onchange();
 assert.deepEqual([...sets],['ads','tracking']);
 await pause.onclick();
 assert.equal(reloads,0);
 assert.equal(elements.reload.hidden,false);
 await elements.reload.onclick();
 assert.equal(reloads,1);
 assert.equal(rules[0].action.type,'allowAllRequests');
 assert.equal(await hide('sub.news.example.com'),false);
 assert.equal(await hide('badnews.example.com'),true);
 await pause.onclick();
 assert.equal(rules.length,0);
 require(process.cwd()+'/options.js');
 await elements.reset.onclick();
 custom.value='https://invalid';
 custom.oninput();
 await save.onclick();
 assert.match(status.textContent,/plain domains/);
 custom.value='Ads.example.com\nads.example.com';
 await save.onclick();
 assert.deepEqual(rules[0].condition.requestDomains,['ads.example.com']);
 await pause.onclick();
 assert.equal(rules.length,2);
 custom.value='other.example';
 await save.onclick();
 assert.match(status.textContent,/changed elsewhere/);
 await elements.reset.onclick();
 ads.checked=false;
 await ads.onchange();
 assert.equal(await hide('example.org'),false);
 const input=elements.import;
 input.files=[{size:200,text:async()=>['0.0.0.0 abc.example','||xyz.example^','@@||safe.example^','abc.example','! comment','ads.test##.ad'].join('\n')}];
 await input.onchange();
 assert.match(status.textContent,/2 added, 2 unsupported/);
 await save.onclick();
 assert.equal(rules.find(r=>r.id===2).condition.requestDomains.length,3);
 local['hidden:news.example.com']=['#ad'];
 await elements.undo.onclick();
 assert.equal(local['hidden:news.example.com'],undefined);
 assert.equal(local.stats.total,3);
 assert.equal(elements.cosmetic.disabled,true);
 console.log('Extension tests passed');
});
