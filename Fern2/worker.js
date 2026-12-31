const dnr = chrome.declarativeNetRequest;
chrome.runtime.onInstalled.addListener(() => {
  dnr.setExtensionActionOptions({displayActionCountAsBadgeText:true});
  chrome.action.setBadgeBackgroundColor({color:'#146752'});
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'pageSettings' || !sender.tab || sender.frameId !== 0) return;
  const host = new URL(sender.url).hostname;
  Promise.all([dnr.getEnabledRulesets(), dnr.getDynamicRules({ruleIds:[1]})]).then(([sets,rules])=>{
    const exceptions = rules.find(r=>r.id===1)?.condition.requestDomains || [];
    const active = !exceptions.some(d=>host===d || host.endsWith('.'+d));
    reply({active,hideAds:active && sets.includes('ads')});
  }).catch(()=>reply({active:false,hideAds:false}));
  return true;
});
