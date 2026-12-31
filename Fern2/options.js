const $=id=>document.getElementById(id);
const dnr=chrome.declarativeNetRequest;
let original, dirty=false;
const BROAD=new Set(['google.com','facebook.com','youtube.com','amazon.com','microsoft.com','apple.com','twitter.com','x.com','linkedin.com','instagram.com']);
function status(text){$('status').textContent=text}
function changed(){
  dirty=true;
  $('save').disabled=!original;
  status('Unsaved changes');
}
async function readLists(){
  const rules=await dnr.getDynamicRules({ruleIds:[1,2]});
  return [1,2].map(id=>(rules.find(r=>r.id===id)?.condition.requestDomains||[]).slice().sort().join('\n'));
}
async function run(fn){
  document.body.inert=true;
  try{await fn()}catch(e){status(e.message)}
  finally{document.body.inert=false}
}
function display(lists){
  original=lists;
  [$('allowed').value,$('custom').value]=lists;
  dirty=false;
  $('save').disabled=true;
}
function diffSummary(oldText,newText){
  const oldSet=new Set(oldText.split('\n').filter(Boolean));
  const newSet=new Set(newText.split('\n').filter(Boolean));
  let add=0,rem=0;
  for(const d of newSet) if(!oldSet.has(d)) add++;
  for(const d of oldSet) if(!newSet.has(d)) rem++;
  return add||rem ? `+${add} / −${rem}` : 'no change';
}
$('reset').onclick=()=>run(async()=>{
  display(await readLists());
  status('');
});
for(const id of ['allowed','custom']){
  $(id).oninput=changed;
  $(id==='allowed'?'exportAllowed':'exportCustom').onclick=()=>run(async()=>{
    const values=domains($(id).value);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([values.join('\n')+'\n'],{type:'text/plain'}));
    link.download='fern-'+id+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    status('Export prepared with '+values.length+(values.length===1?' domain.':' domains.'));
  });
}
$('save').onclick=()=>run(async()=>{
  const lists=[domains($('allowed').value),domains($('custom').value)];
  const broad=lists[1].filter(d=>BROAD.has(d));
  if(broad.length && !confirm('These look very broad and may break many sites:\n'+broad.join(', ')+'\n\nSave anyway?')) return;
  const current=await readLists();
  if(current.some((v,i)=>v!==original[i])) throw Error('Lists changed elsewhere. Export your edits, then revert and reapply them.');
  try{
    await dnr.updateDynamicRules({removeRuleIds:[1,2],addRules:lists.flatMap((l,i)=>l.length?[rule(i+1,l)]:[])});
  }catch(e){throw Error('Save failed. Try a smaller list. '+e.message)}
  const summary=diffSummary(original[1],lists[1].join('\n'));
  display(lists.map(l=>l.join('\n')));
  status('Saved ('+summary+'). Reload open pages when ready.');
});
$('import').onchange=()=>run(async()=>{
  const file=$('import').files[0];
  if(!file) return;
  $('import').value='';
  if(file.size>5000000) throw Error('Choose a text file up to 5 MB.');
  const result=parseList(await file.text(),$('custom').value);
  $('custom').value=result.value;
  if(result.added) changed();
  status(result.added+' added, '+result.skipped+' unsupported lines skipped. Review and save to apply.');
});
window.addEventListener('beforeunload',event=>{
  if(dirty){event.preventDefault();event.returnValue=true}
});
$('reset').onclick();
