const assert=require('node:assert/strict');
const {parseList,domains}=require('../Fern2/lists.js');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
assert.deepEqual(domains('BÜCHER.example. xn--bcher-kva.example'),['xn--bcher-kva.example']);
for(const invalid of ['a.b/c','user@site.org','127.0.0.1','a..b','x.test:123','-ads.test','a.com?x','a%20b.test','a.test#','*.example.org','a'.repeat(64)+'.net'])assert.throws(()=>domains(invalid));
const fixture='0.0.0.0 abc.example\n||xyz.example^\nabc.example\n! comment\nads.test##.ad\n';
assert.deepEqual(parseList(fixture+'@@||safe.example^'),{value:'abc.example\nxyz.example',added:2,skipped:2});
const fs=require('node:fs');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'fern-'));
try{
  const file=path.join(dir,'sample.txt');
  const build=text=>{
    fs.writeFileSync(file,text);
    return JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'../scripts/build-list.cjs'),'ads',file],{stdio:'pipe'}));
  };
  const output=build(fixture);
  assert(output[0].condition.requestDomains.includes('abc.example'));
  assert.deepEqual(output.slice(1),require('../Fern2/ads.json').slice(1));
  assert.throws(()=>build(fixture+'@@||abc.example^'));
}finally{fs.rmSync(dir,{recursive:true})}
console.log('Domain and builder tests passed');
