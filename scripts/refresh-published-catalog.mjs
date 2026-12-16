// Import a reviewed JSON export or an explicitly authorized HTTPS JSON feed. No retailer scraping.
import {readFile,writeFile,rename,unlink,stat} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {validatePublishedFeed} from '../features/catalog/published-model.ts';
const source=process.argv[2]||process.env.FUDO_PUBLISHED_FEED;
if(!source)throw Error('Provide a reviewed JSON file or authorized HTTPS JSON feed. See MARKIIAN_PUBLISHED_CATALOG.md.');
let raw;
if(/^https:\/\//i.test(source)){const r=await fetch(source,{signal:AbortSignal.timeout(25000),headers:{Accept:'application/json'},redirect:'error'});if(!r.ok)throw Error(`Feed HTTP ${r.status}`);const reader=r.body?.getReader();if(!reader)throw Error('Empty response');const chunks=[];let size=0;for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>5_000_000){await reader.cancel();throw Error('Feed exceeds 5 MB');}chunks.push(value);}raw=Buffer.concat(chunks).toString('utf8');}else{if(/^[a-z]+:\/\//i.test(source))throw Error('HTTPS required');if((await stat(source)).size>5_000_000)throw Error('File exceeds 5 MB');raw=await readFile(source,'utf8');}
const offers=validatePublishedFeed(JSON.parse(raw));if(!offers.length)throw Error('Empty feed: previous data preserved.');
for(const p of offers){for(const path of [p.image,p.illustration].filter(Boolean)){if(!(await stat(resolve('public',path.slice(1)))).isFile())throw Error(`Missing local resource: ${path}`);}}
const output=resolve('data/catalog-published.json');const temp=join(dirname(output),`.catalog-published-${process.pid}.tmp`);
try{await writeFile(temp,JSON.stringify(offers,null,2)+'\n',{flag:'wx'});await rename(temp,output);}finally{await unlink(temp).catch(()=>{});}
console.log(`Imported ${offers.length} reviewed offers. Observation dates unchanged.`);
