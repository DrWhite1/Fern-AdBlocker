const assert=require('node:assert/strict');
let layer,style,listener,escape,local={};
const body={contains:()=>true};
function element(){return {style:{setProperty(){}},attachShadow:()=>({append(){}}),append(){},remove(){layer=null}}}
global.location={hostname:'news.example.com'};
global.document={body,readyState:'complete',createElement:element,head:{append(el){style=el}},documentElement:{append(el){layer=el}},querySelectorAll:()=>[1],elementFromPoint:()=>({id:'sponsor',localName:'aside',getBoundingClientRect:()=>({left:0,top:0,width:40,height:30})})};
global.window={addEventListener:(k,fn)=>escape=fn,removeEventListener(){}};
global.CSS={escape:x=>x};
global.chrome={runtime:{sendMessage:async()=>true,onMessage:{addListener:fn=>listener=fn}},storage:{local:{get:async()=>local,set:async x=>Object.assign(local,x)}}};
require(process.cwd()+'/picker.js');
setImmediate(async()=>{
 listener('pick',{},()=>{});escape({key:'Escape',preventDefault(){}});assert.equal(layer,null);
 listener('pick',{},()=>{});layer.onmousemove({});await layer.onclick({preventDefault(){},stopPropagation(){}});
 assert.equal(layer,null);assert.deepEqual(local['hidden:news.example.com'],['aside#sponsor']);
 assert.match(style.textContent,/aside#sponsor\{display:none/);
 console.log('Picker simulation passed');
});
