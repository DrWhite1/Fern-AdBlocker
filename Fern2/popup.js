const $ = id=>document.getElementById(id);
const dnr = chrome.declarativeNetRequest;
let host='', tabId, exceptions=[], dirty=false;
function domains(value){
  const result=new Set();
  for(const entry of value.trim().split(/\s+/).filter(Boolean)){
    const d=entry.toLowerCase();
    if(d.length>253 || !d.includes('.') || d.split('.').some(s=>!/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/.test(s)))
      throw Error('Enter plain domains only. Check '+entry.slice(0,40));
    result.add(d);
  }
  return [...result].sort();
}
function rule(id,list){
  return {id,priority:id===1?100:2,action:{type:id===1?'allowAllRequests':'block'},
    condition:{requestDomains:list,...(id===1?{resourceTypes:['main_frame']}:{excludedResourceTypes:['main_frame']})}};
}
function pauseDomain(){
  return exceptions.filter(d=>host===d || host.endsWith('.'+d)).sort((a,b)=>a.length-b.length)[0];
}
async function refresh(){
  const [sets,rules]=await Promise.all([dnr.getEnabledRulesets(),dnr.getDynamicRules()]);
  for(const id of ['ads','tracking']) $(id).checked=sets.includes(id);
  const list=id=>rules.find(r=>r.id===id)?.condition.requestDomains||[];
  exceptions=list(1);
  if(!dirty){
    $('allowed').value=exceptions.join('\n');
    $('custom').value=list(2).join('\n');
  }
  const saved=host ? (await chrome.storage.local.get('hidden:'+host))['hidden:'+host] || [] : [];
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
  if(/^https?:\/\//.test(tab?.url)){host=new URL(tab.url).hostname;tabId=tab.id}
});
for(const id of ['ads','tracking']){
  $(id).onchange=()=>run(async()=>{
    await dnr.updateEnabledRulesets({[$(id).checked?'enableRulesetIds':'disableRulesetIds']:[id]});
    $('status').textContent='Saved. Reload open pages to apply.';
  });
}
for(const id of ['allowed','custom']) $(id).oninput=()=>{dirty=true};
$('save').onclick=()=>run(async()=>{
  const lists=[domains($('allowed').value),domains($('custom').value)];
  await dnr.updateDynamicRules({removeRuleIds:[1,2],addRules:lists.flatMap((l,i)=>l.length?[rule(i+1,l)]:[])});
  dirty=false;
  $('status').textContent='Saved. Reload open pages to apply.';
});
$('pause').onclick=()=>run(async()=>{
  if(dirty) throw Error('Save your domain edits first.');
  const parent=pauseDomain();
  const next=parent?exceptions.filter(d=>host!==d && !host.endsWith('.'+d)):domains([...exceptions,host].join('\n'));
  await dnr.updateDynamicRules({removeRuleIds:[1],addRules:next.length?[rule(1,next)]:[]});
  await chrome.tabs.reload(tabId);
});
$('check').onclick=()=>run(async()=>{
  const results=[];
  for(const [id,domain] of [['ads','doubleclick.net'],['tracking','google-analytics.com'],['control','static.example.org']]){
    const {matchedRules}=await dnr.testMatchOutcome({url:'https://'+domain+'/sample.js',initiator:'https://news.example.com',type:'script'});
    results.push(id+' '+(matchedRules.length?'blocked':'allowed'));
  }
  $('status').textContent='Simulated requests • '+results.join(' · ');
});
$('pick').onclick=()=>run(async()=>{
  if(dirty) throw Error('Save your domain edits first.');
  try {
    await chrome.tabs.sendMessage(tabId,'pick',{frameId:0});
    window.close();
  } catch {throw Error('Reload the page and try again. Some browser pages restrict extensions.')}
});
$('undo').onclick=()=>run(async()=>{
  const key='hidden:'+host;
  const list=(await chrome.storage.local.get(key))[key]||[];
  list.pop();
  if(list.length) await chrome.storage.local.set({[key]:list});
  else await chrome.storage.local.remove(key);
  try{await chrome.tabs.sendMessage(tabId,'update',{frameId:0})}
  catch{$('status').textContent='Reload the page to see the change.'}
});
function parseList(text,existing){
  const all=new Set(domains(existing));
  const initial=all.size;
  let skipped=0;
  for(let row of text.split(/\r?\n/)){
    row=row.trim();
    if(!row || /^[!#\[]/.test(row)) continue;
    const value=row.replace(/\s+#.*$/,'').replace(/^(?:0\.0\.0\.0|127\.0\.0\.1|::1?)\s+/,'').replace(/^\|\|([\w.-]+)\^$/,'$1');
    if(!/^[a-z0-9.-]+$/i.test(value) || !/[a-z]/i.test(value)){skipped++;continue}
    try{all.add(domains(value)[0])}catch{skipped++}
  }
  return {value:[...all].sort().join('\n'),added:all.size-initial,skipped};
}
$('import').onchange=()=>run(async()=>{
  const file=$('import').files[0];
  if(!file) return;
  $('import').value='';
  if(file.size>5000000) throw Error('Choose a text file under 5 MB.');
  const result=parseList(await file.text(),$('custom').value);
  $('custom').value=result.value;
  dirty=true;
  $('report').textContent=result.added+' added, '+result.skipped+' unsupported lines skipped. Review and save to apply.';
});
