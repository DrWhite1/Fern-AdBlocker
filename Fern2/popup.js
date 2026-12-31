const $ = id=>document.getElementById(id);
const dnr = chrome.declarativeNetRequest;
const extras=['consent','experiments','email','chat','social','telemetry','affiliate'];
const categories=['ads','tracking',...extras];
let host='', tabId, exceptions=[];
function pauseDomain(){
  return exceptions.filter(d=>host===d || host.endsWith('.'+d)).sort((a,b)=>a.length-b.length)[0];
}
async function refresh(){
  const [sets,rules,store]=await Promise.all([
    dnr.getEnabledRulesets(),
    dnr.getDynamicRules({ruleIds:[1]}),
    host ? chrome.storage.local.get('noCosmetic:'+host) : Promise.resolve({})
  ]);
  for(const id of categories) $(id).checked=sets.includes(id);
  const count=extras.filter(id=>sets.includes(id)).length;
  $('strict').checked=count===extras.length;
  $('strict').indeterminate=count>0 && count<extras.length;
  $('summary').textContent='Choose filters · '+count+' of '+extras.length+' enabled';
  const list=id=>rules.find(r=>r.id===id)?.condition.requestDomains||[];
  exceptions=list(1);
  const saved=host ? (await chrome.storage.local.get('hidden:'+host))['hidden:'+host] || [] : [];
  $('cosmetic').checked=host && !store['noCosmetic:'+host] && sets.includes('ads') && !pauseDomain();
  $('cosmetic').disabled=!host || !!pauseDomain();
  $('pick').disabled=!host || !!pauseDomain();
  $('undo').disabled=!saved.length;
  $('undo').textContent=saved.length?'Undo hide ('+saved.length+')':'Undo hide';
  $('host').textContent=host||'Open a website to pause Fern';
  $('pause').disabled=!host || !host.includes('.') || host.includes(':');
  $('pause').textContent=pauseDomain()?'Resume on '+pauseDomain():'Pause on this site';
}
async function run(fn){
  document.body.inert=true;
  $('status').textContent='';
  try{await fn()}
  catch(e){$('status').textContent=e.message}
  finally{
    try{await refresh()}catch(e){$('status').textContent=e.message}
    document.body.inert=false;
  }
}
run(async()=>{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(/^https?:\/\//.test(tab?.url)){host=new URL(tab.url).hostname;tabId=tab.id;
    try {
      const {rulesMatchedInfo}=await dnr.getMatchedRules({tabId,minTimeStamp:Date.now()-300000});
      const hits=rulesMatchedInfo.filter(m=>m.rule.ruleId!==1).length;
      $('count').textContent=hits+' block matches on this tab · last 5 min';
      const stats=await chrome.storage.local.get('stats');
      const total=(stats.stats?.total||0)+hits;
      await chrome.storage.local.set({stats:{total,updated:Date.now()}});
    }catch{ $('count').textContent='See toolbar badge for activity'; }
  }
});
for(const id of [...categories,'strict']){
  $(id).onchange=()=>run(async()=>{
    const ids=id==='strict'?extras:[id];
    await dnr.updateEnabledRulesets({[$(id).checked?'enableRulesetIds':'disableRulesetIds']:ids});
    $('status').textContent='Saved. Reload open pages to apply.';
  });
}
$('cosmetic').onchange=()=>run(async()=>{
  if(!host) return;
  if($('cosmetic').checked) await chrome.storage.local.remove('noCosmetic:'+host);
  else await chrome.storage.local.set({'noCosmetic:'+host:true});
  try{await chrome.tabs.sendMessage(tabId,{type:'update'},{frameId:0})}catch{}
  $('status').textContent='Saved for this site. Reload to apply fully.';
});
$('pause').onclick=()=>run(async()=>{
  const parent=pauseDomain();
  const next=parent?exceptions.filter(d=>host!==d && !host.endsWith('.'+d)):domains([...exceptions,host].join('\n'));
  await dnr.updateDynamicRules({removeRuleIds:[1],addRules:next.length?[rule(1,next)]:[]});
  $('reload').hidden=false;
  $('status').textContent='Saved. Reload now or later to apply. Reloading may discard unsaved work.';
});
$('check').onclick=()=>run(async()=>{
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
  $('status').textContent='Simulated requests • '+results.join(' · ');
});
$('pick').onclick=()=>run(async()=>{
  try {
    await chrome.tabs.sendMessage(tabId,{type:'pick'},{frameId:0});
    window.close();
  } catch {throw Error('Reload the page and try again. Some browser pages restrict extensions.')}
});
$('undo').onclick=()=>run(async()=>{
  const key='hidden:'+host;
  const list=(await chrome.storage.local.get(key))[key]||[];
  list.pop();
  if(list.length) await chrome.storage.local.set({[key]:list});
  else await chrome.storage.local.remove(key);
  try{await chrome.tabs.sendMessage(tabId,{type:'update'},{frameId:0})}
  catch{$('status').textContent='Reload the page to see the change.'}
});
$('manage').onclick=()=>run(()=>chrome.runtime.openOptionsPage());
$('reload').onclick=()=>run(async()=>{
  const tab=await chrome.tabs.get(tabId);
  if(!tab.url || new URL(tab.url).hostname!==host) throw Error('Site changed. Reopen Fern on the current page.');
  await chrome.tabs.reload(tabId);
  window.close();
});
