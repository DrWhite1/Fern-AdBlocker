const dnr = chrome.declarativeNetRequest;
const known = chrome.runtime.getManifest().declarative_net_request.rule_resources.map(r=>r.id);

// Static rules can reset on extension updates. Keep the last explicit choices
// in the browser profile and serialize writes even if the popup is closed.
async function restoreFilters() {
  const {filterChoices}=await chrome.storage.local.get('filterChoices');
  const current=await dnr.getEnabledRulesets();
  if(!filterChoices) return current;
  const enableRulesetIds=known.filter(id=>filterChoices[id]===true && !current.includes(id));
  const disableRulesetIds=known.filter(id=>filterChoices[id]===false && current.includes(id));
  if(enableRulesetIds.length || disableRulesetIds.length)
    await dnr.updateEnabledRulesets({enableRulesetIds,disableRulesetIds});
  return dnr.getEnabledRulesets();
}
let pending=restoreFilters().catch(error=>{
  console.warn('Could not restore Fern filters',error);
});
async function updateFilters(ids,enabled) {
  const previous=await dnr.getEnabledRulesets();
  const next=known.filter(id=>ids.includes(id)?enabled:previous.includes(id));
  const choices=Object.fromEntries(known.map(id=>[id,next.includes(id)]));
  await dnr.updateEnabledRulesets({[enabled?'enableRulesetIds':'disableRulesetIds']:ids});
  try { await chrome.storage.local.set({filterChoices:choices}); }
  catch(e) {
    await dnr.updateEnabledRulesets({enableRulesetIds:previous,disableRulesetIds:known.filter(id=>!previous.includes(id))});
    throw e;
  }
}
chrome.runtime.onInstalled.addListener(() => {
  dnr.setExtensionActionOptions({displayActionCountAsBadgeText:true});
  chrome.action.setBadgeBackgroundColor({color:'#146752'});
});
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type==='filters'){
    if(sender.url!==chrome.runtime.getURL('popup.html')) return;
    const {ids,enabled}=message;
    if(ids && (!Array.isArray(ids)||!ids.length||!ids.every(id=>known.includes(id))||typeof enabled!=='boolean')) return;
    const task=pending.then(async()=>{
      if(ids) await updateFilters(ids,enabled);
      return dnr.getEnabledRulesets();
    });
    pending=task.catch(()=>{});
    task.then(sets=>reply({sets}),e=>reply({error:e.message}));
    return true;
  }
  if(message?.type!=='pageSettings' || !sender.tab || sender.frameId!==0) return;
  const host=new URL(sender.url).hostname;
  Promise.all([
    pending.then(()=>dnr.getEnabledRulesets()),
    dnr.getDynamicRules({ruleIds:[1]}),
    chrome.storage.local.get('noCosmetic:'+host)
  ]).then(([sets,rules,store])=>{
    const exceptions=rules.find(r=>r.id===1)?.condition.requestDomains||[];
    const active=!exceptions.some(d=>host===d || host.endsWith('.'+d));
    reply({active,hideAds:active && sets.includes('ads') && !store['noCosmetic:'+host]});
  }).catch(()=>reply({active:false,hideAds:false}));
  return true;
});
