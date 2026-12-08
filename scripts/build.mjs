import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const engine=read('../src/engine.mjs').replace(/\nexport \{roster,optional,createEngine\};\s*$/,'');
const state=JSON.parse(read('../data/competition.json'));
const safe=JSON.stringify(state).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const html=read('../src/index.template.html').replace('/*__ENGINE__*/',()=>engine).replace('/*__STATE__*/',()=>safe);
mkdirSync(new URL('../dist/',import.meta.url),{recursive:true});
writeFileSync(new URL('../dist/index.html',import.meta.url),html);
console.log('Public website built.');
