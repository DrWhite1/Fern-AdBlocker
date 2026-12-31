// Pick a single element in the main document. Store selectors per hostname.
const key = 'hidden:' + location.hostname;
let stopPicker;
function renderHidden(selectors) {
  let style = renderHidden.style;
  if (!style) {
    style = renderHidden.style = document.createElement('style');
    (document.head || document.documentElement).append(style);
  }
  style.textContent = selectors.map(s=>s+'{display:none!important}').join('\n');
}
async function loadHidden() {
  const settings = await pageSettings;
  if (!settings?.active) return;
  const saved = await chrome.storage.local.get(key);
  if (saved[key]?.length || renderHidden.style) renderHidden(saved[key] || []);
}
loadHidden().catch(()=>{});
function selectorFor(el) {
  const parts=[];
  let depth=0;
  while(el && el!==document.body && depth<8) {
    const tag=CSS.escape(el.localName);
    if(el.id && !/[0-9]{6,}/.test(el.id) && el.id.length<100 && document.querySelectorAll('#'+CSS.escape(el.id)).length===1) {
      parts.unshift(tag+'#'+CSS.escape(el.id));
      return parts.join(' > ');
    }
    const names=Array.from(el.classList).filter(x=>x.length<64 && !/[0-9]{6,}/.test(x) && !/^(ad|ads|advert|sponsor)/i.test(x));
    const anchors=['data-testid','data-ad-slot','data-ad-unit','data-id'].flatMap(attr=>{
      const value=el.getAttribute(attr);
      return value && value.length<80 ? [tag+'['+attr+'="'+CSS.escape(value)+'"]'] : [];
    });
    for(const anchor of [...anchors,...names.slice(0,2).map(n=>tag+'.'+CSS.escape(n))]){
      if(document.querySelectorAll(anchor).length===1) return [anchor,...parts].join(' > ');
    }
    let part=tag+names.slice(0,2).map(x=>'.'+CSS.escape(x)).join('');
    if(!el.parentElement) return '';
    if(el.parentElement.querySelectorAll(':scope > '+part).length>1)
      part+=':nth-child('+(Array.from(el.parentElement.children).indexOf(el)+1)+')';
    parts.unshift(part);
    el=el.parentElement;
    depth++;
  }
  return parts.length ? (el===document.body?'body > ':'')+parts.join(' > ') : '';
}
function pick() {
  stopPicker?.();
  const layer=document.createElement('div');
  layer.style.cssText='all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;cursor:crosshair!important';
  const shadow=layer.attachShadow({mode:'closed'});
  const box=document.createElement('div'), label=document.createElement('div');
  label.textContent='Fern  •  Click to hide on this site  /  Esc to cancel';
  label.style.cssText='position:fixed;top:16px;left:50%;transform:translateX(-50%);background:#115746;color:white;padding:12px 18px;font:600 14px system-ui;border-radius:20px;pointer-events:none';
  box.style.cssText='position:fixed;outline:3px solid #22d69b;background:#22d69b33;pointer-events:none';
  shadow.append(box,label);
  document.documentElement.append(layer);
  function target(e) {
    layer.style.setProperty('pointer-events','none','important');
    const el=document.elementFromPoint(e.clientX,e.clientY);
    layer.style.setProperty('pointer-events','auto','important');
    return el && el!==document.body && document.body.contains(el) ? el : null;
  }
  function cancel(e){if(e.key==='Escape'){e.preventDefault();stopPicker()}}
  stopPicker=()=>{
    layer.remove();
    window.removeEventListener('keydown',cancel,true);
    stopPicker=null;
  };
  window.addEventListener('keydown',cancel,true);
  layer.onmousemove=e=>{
    const rect=target(e)?.getBoundingClientRect();
    box.hidden=!rect;
    if(rect) for(const prop of ['left','top','width','height']) box.style[prop]=rect[prop]+'px';
  };
  layer.onclick=async e=>{
    e.preventDefault(); e.stopPropagation();
    const el=target(e);
    if(!el) return;
    try{
      const selector=selectorFor(el);
      if(!selector || selector.length>2048 || document.querySelectorAll(selector).length!==1 || document.querySelector(selector)!==el)
        throw Error('Choose a smaller element');
      const saved=(await chrome.storage.local.get(key))[key]||[];
      const next=[...new Set([...saved,selector])];
      await chrome.storage.local.set({[key]:next});
      renderHidden(next);
      stopPicker?.();
    }catch{label.textContent='Could not save this selection. Try again or press Esc.'}
  };
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.type==='pick'){pick();reply(true)}
  if(msg?.type==='update'){loadHidden().catch(()=>{});reply(true)}
});
