import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url),scope='https://example.test/game/',listeners={},stores=new Map(),deleted=[];
const key=v=>new URL(typeof v==='string'?v:v.url,scope).href;
function cache(name){if(!stores.has(name))stores.set(name,new Map());const entries=stores.get(name);return {
 async add(file){const bytes=readFileSync(new URL(file,root));entries.set(key(file),new Response(bytes,{headers:{'Content-Type':file.endsWith('.webp')?'image/webp':'text/javascript'}}))},
 async addAll(files){for(const file of files)await this.add(file)},
 async match(value){return entries.get(key(value))?.clone()},async put(value,response){entries.set(key(value),response)},
};}
let fetchCalls=0;const self={registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(name,fn)=>listeners[name]=fn};
runInNewContext(readFileSync(new URL('sw.js',root),'utf8'),{self,caches:{open:async name=>cache(name),keys:async()=>[...stores.keys()],delete:async name=>{deleted.push(name);return stores.delete(name)}},fetch:async()=>{fetchCalls++;throw Error('Network offline')},URL,Response,Request});
let installing;listeners.install({waitUntil:p=>installing=p});await installing;
const prefix='meat-eor-remastered-',current=[...stores.keys()].find(n=>n.startsWith(prefix));assert(current);
const assets=["settings.js","paopao-visit.js", "paopao-visit-art.json", "paopao-visit-face-squish.webp", "paopao-visit-incoming-punch.webp", "paopao-visit-silly-tongue-squint.webp", "practice.js", "paopao-splats.webp", "habitat.js", "blob-fountain.webp", "blob-sleep-prone.webp", "blob-bounce.webp", "scavenger-blobs.webp", "scavenger-creatures.webp", "scavenger-walk.webp", "scavenger-cry.webp", "scavenger-chew.webp", "scavenger-digest.webp", "cleanup-trucks.webp"];
for(const name of assets){let response;listeners.fetch({request:new Request(scope+name),respondWith:p=>response=p});assert(response,'New habitat asset routed through worker: '+name);const served=await response;assert.equal(served.status,200);assert.deepEqual(Buffer.from(await served.arrayBuffer()),readFileSync(new URL(name,root)),'Offline bytes match '+name);}
assert.equal(fetchCalls,0,'Cached habitat runs without network requests');
stores.set(prefix+'old-build',new Map());stores.set('unrelated-application',new Map());let activating;listeners.activate({waitUntil:p=>activating=p});await activating;
assert.deepEqual(deleted,[prefix+'old-build']);assert(stores.has(current)&&stores.has('unrelated-application'));
console.log('PASS: all habitat, practice and screen-punch assets install and serve exact offline bytes; cache activation preserves unrelated data');
