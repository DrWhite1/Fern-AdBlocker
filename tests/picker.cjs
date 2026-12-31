const assert=require('node:assert/strict');
global.pageSettings=Promise.resolve({active:true});
let layer,style,listener,escape,local={};
const body={contains:()=>true};
function element(){return {style:{setProperty(){}},attachShadow:()=>({append(){}}),append(){},remove(){layer=null}}}
global.location={hostname:'news.example.com'};
global.document={body,readyState:'complete',createElement:element,head:{append(el){style=el}},documentElement:{append(el){layer=el}},querySelector:()=>selected,querySelectorAll:()=>[1],elementFromPoint:()=>({id:'sponsor',localName:'aside',getBoundingClientRect:()=>({left:0,top:0,width:40,height:30})})};
global.window={addEventListener:(k,fn)=>escape=fn,removeEventListener(){}};
global.CSS={escape:x=>x};
global.chrome={runtime:{sendMessage:async()=>true,onMessage:{addListener:fn=>listener=fn}},storage:{local:{get:async()=>local,set:async x=>Object.assign(local,x)}}};
require(process.cwd()+'/picker.js');
let selected=document.elementFromPoint();
document.elementFromPoint=()=>selected;
setImmediate(async()=>{
 listener({type:'pick'},{},()=>{});escape({key:'Escape',preventDefault(){}});assert.equal(layer,null);
 listener({type:'pick'},{},()=>{});layer.onmousemove({});await layer.onclick({preventDefault(){},stopPropagation(){}});
 assert.equal(layer,null);assert.deepEqual(local['hidden:news.example.com'],['aside#sponsor']);
 assert.match(style.textContent,/aside#sponsor\{display:none/);
 const select=async el=>{
   selected=el;
   listener({type:'pick'}, {},()=>{});
   await layer.onclick({preventDefault(){},stopPropagation(){}});
 };
 await select({localName:'div',id:'random999999',classList:['promo'],getAttribute:k=>k==='data-testid'?'paid':null});
 assert.equal(local['hidden:news.example.com'].at(-1),'div[data-testid="paid"]');
 await select({localName:'aside',classList:['promo'],getAttribute:()=>null});
 assert.equal(local['hidden:news.example.com'].at(-1),'aside.promo');
 await select(body);
 assert(layer);
 escape({key:'Escape',preventDefault(){}});
 assert.equal(local['hidden:news.example.com'].length,3);
 console.log('Picker simulation passed');
});
