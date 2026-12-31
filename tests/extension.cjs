const assert=require('node:assert/strict'), fs=require('fs');
const m=JSON.parse(fs.readFileSync('manifest.json'));
Object.values(m.icons).forEach(f=>assert(fs.existsSync(f)));
const sets=new Set(),rules=[],elements={};
for(const {id,path} of m.declarative_net_request.rule_resources){
 sets.add(id);
 const rs=JSON.parse(fs.readFileSync(path));
 assert.equal(new Set(rs.map(r=>r.id)).size,rs.length);
 assert(rs.every(r=>r.action.type==='block'));
 assert(rs[0].condition.requestDomains.every(d=>/^[a-z0-9.-]+$/.test(d)));
}
for(const [,id] of fs.readFileSync('popup.html','utf8').matchAll(/id="(\w+)"/g))elements[id]={};
global.document={body:{},getElementById:id=>elements[id]};
let listener,reloads=0;
const local={};global.chrome={storage:{local:{get:async()=>local,set:async obj=>Object.assign(local,obj),remove:async k=>delete local[k]}},runtime:{onInstalled:{addListener(){}},onMessage:{addListener(fn){listener=fn}}},tabs:{query:async()=>[{id:7,url:'https://news.example.com'}],reload:async id=>{assert.equal(id,7);reloads++}},declarativeNetRequest:{
getEnabledRulesets:async()=>[...sets],getDynamicRules:async()=>rules,
updateEnabledRulesets:async opt=>opt.disableRulesetIds.forEach(id=>sets.delete(id)),
updateDynamicRules:async({removeRuleIds,addRules})=>rules.splice(0,rules.length,...rules.filter(r=>!removeRuleIds.includes(r.id)),...addRules)
}};
require(process.cwd()+'/worker.js');
require(process.cwd()+'/popup.js');
const hide=host=>new Promise(resolve=>listener('hide',{frameId:0,tab:{},url:'https://'+host},resolve));
setImmediate(async()=>{
 const {pause,allowed,custom,save,ads,status}=elements;
 assert.equal(await hide('news.example.com'),true);
 await pause.onclick();assert.equal(reloads,1);assert.equal(rules[0].action.type,'allowAllRequests');
 assert.equal(await hide('sub.news.example.com'),false);assert.equal(await hide('badnews.example.com'),true);
 await pause.onclick();assert.equal(rules.length,0);
 custom.value='https://invalid';custom.oninput();await save.onclick();assert.match(status.textContent,/plain domains/);
 custom.value='Ads.example.com\nads.example.com';await save.onclick();assert.deepEqual(rules[0].condition.requestDomains,['ads.example.com']);
 await pause.onclick();assert.equal(rules.length,2);
 ads.checked=false;await ads.onchange();assert.equal(await hide('example.org'),false);
 const input=elements.import;input.files=[{size:200,text:async()=>['0.0.0.0 abc.example','||xyz.example^','@@||safe.example^','abc.example','! comment','ads.test##.ad'].join(String.fromCharCode(10))}];await input.onchange();assert.match(elements.report.textContent,/2 added, 2 unsupported/);await save.onclick();assert.equal(rules.find(r=>r.id===2).condition.requestDomains.length,3);local['hidden:news.example.com']=['#ad'];await elements.undo.onclick();assert.equal(Object.keys(local).length,0);console.log('Passed');
});
