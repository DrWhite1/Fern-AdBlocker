// Merge a reviewed local extract into a copy of the bundled rules.
const fs=require('node:fs');
const {parseList,domains}=require('../Fern2/lists.js');
const [kind,source]=process.argv.slice(2);
if(!['ads','tracking'].includes(kind)||!source) throw Error('Usage: node scripts/build-list.cjs ads|tracking input.txt > candidate.json');
const rules=require('../Fern2/'+kind+'.json');
const input=fs.readFileSync(source,'utf8');
if(/^\s*@@/m.test(input)) throw Error('Exceptions detected. Use a reviewed domain-only extract.');
const result=parseList(input,rules[0].condition.requestDomains.join('\n'));
if(!result.added) throw Error('No new domains found.');
rules[0].condition.requestDomains=domains(result.value);
console.error(result.added+' new domains, '+result.skipped+' unsupported lines skipped.');
process.stdout.write(JSON.stringify(rules,null,2)+'\n');
