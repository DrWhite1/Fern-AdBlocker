// Shared by the popup, options page and offline list builder.
function domains(value) {
  const result = new Set();
  for (const raw of value.trim().split(/\s+/).filter(Boolean)) {
    const invalid = () => Error('Use plain domains like ads.example.org. Check “'+raw.slice(0,60)+'”.');
    if (!/^[\p{L}\p{M}\p{N}.\u3002\uff0e\uff61-]+$/u.test(raw)) throw invalid();
    let host;
    try { host = new URL('https://'+raw).hostname.replace(/\.$/,''); }
    catch { throw invalid(); }
    const labels = host.split('.');
    if (host.length>253 || labels.length<2 || /^[0-9.]+$/.test(host) ||
        labels.some(s=>!/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/.test(s))) throw invalid();
    result.add(host);
  }
  return [...result].sort();
}
function parseList(text,existing='') {
  const all=new Set(domains(existing));
  const initial=all.size;
  let skipped=0;
  for(let row of text.split(/\r?\n/)){
    row=row.trim();
    if(!row || /^[!#\[]/.test(row)) continue;
    const value=row.replace(/\s+#.*$/,'').replace(/^(?:0\.0\.0\.0|127\.0\.0\.1|::1?)\s+/,'').replace(/^\|\|([^\s^]+)\^$/,'$1');
    if(!value || /\s/.test(value)){skipped++;continue}
    try{all.add(domains(value)[0])}catch{skipped++}
  }
  return {value:[...all].sort().join('\n'),added:all.size-initial,skipped};
}
function rule(id,list){
  return {id,priority:id===1?100:2,action:{type:id===1?'allowAllRequests':'block'},
    condition:{requestDomains:list,...(id===1?{resourceTypes:['main_frame']}:{excludedResourceTypes:['main_frame']})}};
}
if(typeof module!=='undefined') module.exports={domains,parseList,rule};
