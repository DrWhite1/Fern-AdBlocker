const $ = id=>document.getElementById(id);
const dnr = chrome.declarativeNetRequest;
const extras=['consent','experiments','email','chat','social','telemetry','affiliate'];
const categories=['ads','tracking',...extras];
let host='', tabId, exceptions=[];
function pauseDomain(){
  return exceptions.filter(d=>host===d || host.endsWith('.'+d)).sort((a,b)=>a.length-b.length)[0];
}
async function refresh(){
  try {
    const [sets,rules,store]=await Promise.all([
      dnr.getEnabledRulesets(),
      dnr.getDynamicRules({ruleIds:[1]}),
      host ? chrome.storage.local.get('noCosmetic:'+host) : Promise.resolve({})
    ]);
    for(const id of categories) if($(id)) $(id).checked=sets.includes(id);
    const count=extras.filter(id=>sets.includes(id)).length;
    if($('strict')){
      $('strict').checked=count===extras.length;
      $('strict').indeterminate=count>0 && count<extras.length;
    }
    if($('summary')) $('summary').textContent='Choose filters · '+count+' of '+extras.length+' enabled';
    const list=id=>rules.find(r=>r.id===id)?.condition.requestDomains||[];
    exceptions=list(1);
    const saved=host ? (await chrome.storage.local.get('hidden:'+host))['hidden:'+host] || [] : [];
    if($('cosmetic')){
      $('cosmetic').checked=!!(host && !store['noCosmetic:'+host] && sets.includes('ads') && !pauseDomain());
      $('cosmetic').disabled=!host || !!pauseDomain();
    }
    if($('pick')) $('pick').disabled=!host || !!pauseDomain();
    if($('undo')){
      $('undo').disabled=!saved.length;
      $('undo').textContent=saved.length?'Undo hide ('+saved.length+')':'Undo hide';
    }
    if($('host')) $('host').textContent=host||'Open a website to pause Fern';
    if($('pause')){
      $('pause').disabled=!host || !host.includes('.') || host.includes(':');
      $('pause').textContent=pauseDomain()?'Resume on '+pauseDomain():'Pause on this site';
    }
  } catch(e) {
    if($('status')) $('status').textContent='Could not load settings: '+(e.message||e);
  }
}
async function run(fn){
  if(document.body) document.body.inert=true;
  if($('status')) $('status').textContent='';
  try{await fn()}
  catch(e){if($('status')) $('status').textContent=e.message||String(e)}
  finally{
    try{await refresh()}catch{}
    if(document.body) document.body.inert=false;
  }
}
// Robust init: always try to detect the tab, but never leave the UI stuck.
(async()=>{
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(tab && /^https?:\/\//.test(tab.url||'')){
      host=new URL(tab.url).hostname;
      tabId=tab.id;
      try {
        const {rulesMatchedInfo}=await dnr.getMatchedRules({tabId,minTimeStamp:Date.now()-300000});
        const hits=(rulesMatchedInfo||[]).filter(m=>m.rule?.ruleId!==1).length;
        if($('count')) $('count').textContent=hits+' block matches on this tab · last 5 min';
        const stats=await chrome.storage.local.get('stats');
        const total=(stats.stats?.total||0)+hits;
        await chrome.storage.local.set({stats:{total,updated:Date.now()}});
      } catch {
        if($('count')) $('count').textContent='See toolbar badge for activity';
      }
    }
  } catch(e) {
    if($('status')) $('status').textContent='Tab info unavailable: '+(e.message||e);
  }
  await refresh();
})();
for(const id of [...categories,'strict']){
  const el=$(id);
  if(!el) continue;
  el.onchange=()=>run(async()=>{
    const ids=id==='strict'?extras:[id];
    await dnr.updateEnabledRulesets({[el.checked?'enableRulesetIds':'disableRulesetIds']:ids});
    if($('status')) $('status').textContent='Saved. Reload open pages to apply.';
  });
}
if($('cosmetic')) $('cosmetic').onchange=()=>run(async()=>{
  if(!host) return;
  if($('cosmetic').checked) await chrome.storage.local.remove('noCosmetic:'+host);
  else await chrome.storage.local.set({'noCosmetic:'+host:true});
  try{await chrome.tabs.sendMessage(tabId,{type:'update'},{frameId:0})}catch{}
  if($('status')) $('status').textContent='Saved for this site. Reload to apply fully.';
});
if($('pause')) $('pause').onclick=()=>run(async()=>{
  const parent=pauseDomain();
  const next=parent?exceptions.filter(d=>host!==d && !host.endsWith('.'+d)):domains([...exceptions,host].join('\n'));
  await dnr.updateDynamicRules({removeRuleIds:[1],addRules:next.length?[rule(1,next)]:[]});
  if($('reload')) $('reload').hidden=false;
  if($('status')) $('status').textContent='Saved. Reload now or later to apply. Reloading may discard unsaved work.';
});
if($('check')) $('check').onclick=()=>run(async()=>{
  if(!dnr.testMatchOutcome) throw Error('Rule checks require an unpacked installation in a supported browser.');
  const results=[];
  const probes=[['ads','doubleclick.net'],['tracking','google-analytics.com'],['control','static.example.org'],
    ['consent','cdn.cookielaw.org'],['experiments','cdn.optimizely.com'],['email','mailtrack.io'],
    ['chat','widget.intercom.io'],['social','connect.facebook.net'],['telemetry','vortex.data.microsoft.com'],
    ['affiliate','www.awin1.com']];
  for(const [id,domain] of probes){
    const {matchedRules}=await dnr.testMatchOutcome({url:'https://'+domain+'/sample.js',initiator:'https://news.example.com',type:'script'});
    results.push(id+' '+(matchedRules.length?'blocked':'allowed'));
  }
  if($('status')) $('status').textContent='Simulated requests • '+results.join(' · ');
});
if($('pick')) $('pick').onclick=()=>run(async()=>{
  try {
    await chrome.tabs.sendMessage(tabId,{type:'pick'},{frameId:0});
    window.close();
  } catch {throw Error('Reload the page and try again. Some browser pages restrict extensions.')}
});
if($('undo')) $('undo').onclick=()=>run(async()=>{
  const key='hidden:'+host;
  const list=(await chrome.storage.local.get(key))[key]||[];
  list.pop();
  if(list.length) await chrome.storage.local.set({[key]:list});
  else await chrome.storage.local.remove(key);
  try{await chrome.tabs.sendMessage(tabId,{type:'update'},{frameId:0})}
  catch{if($('status')) $('status').textContent='Reload the page to see the change.'}
});
if($('manage')) $('manage').onclick=()=>run(()=>chrome.runtime.openOptionsPage());
if($('reload')) $('reload').onclick=()=>run(async()=>{
  const tab=await chrome.tabs.get(tabId);
  if(!tab.url || new URL(tab.url).hostname!==host) throw Error('Site changed. Reopen Fern on the current page.');
  await chrome.tabs.reload(tabId);
  window.close();
});
