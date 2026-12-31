const dnr = chrome.declarativeNetRequest;
chrome.runtime.onInstalled.addListener(() => {
  dnr.setExtensionActionOptions({displayActionCountAsBadgeText:true});
  chrome.action.setBadgeBackgroundColor({color:'#146752'});
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!['active','hide'].includes(message) || !sender.tab || sender.frameId !== 0) return;
  const host = new URL(sender.url).hostname;
  Promise.all([dnr.getEnabledRulesets(), dnr.getDynamicRules({ruleIds:[1]})]).then(([sets,rules])=>{
    const exceptions = rules.find(r=>r.id===1)?.condition.requestDomains || [];
    reply((message==='active' || sets.includes('ads')) && !exceptions.some(d=>host===d || host.endsWith('.'+d)));
  }).catch(()=>reply(false));
  return true;
});
