import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function rocketAppearanceTier('),html.indexOf('function loadUpgradeArt('));
const effects=html.slice(html.indexOf('const explosionEffects ='),html.indexOf('const rocketTrails ='));
const api=new Function('state',`const MAX_ROCKET_SIZE=6;${effects}${source};return {rocketAppearanceTier,upgradeEffectPlan}`)({upgrades:{rocketSize:4}});
assert.equal(api.rocketAppearanceTier(),4);
for(const value of [-1,0,null,NaN])assert.equal(api.rocketAppearanceTier(value),1);
assert.equal(api.rocketAppearanceTier(9),6);
const styles=['classic','ember','comet','spiral','solar','ultimate'];
assert.equal(new Set(styles.map(id=>JSON.stringify(api.upgradeEffectPlan(id,4)))).size,6);
for(const style of styles)for(let frame=0;frame<8;frame++){
 const plan=api.upgradeEffectPlan(style,frame);
 assert(plan.blast>=0&&plan.blast<8&&plan.ring>=8&&plan.ring<12);
}
const script=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const handlers={},cached=[];
vm.runInNewContext(script,{self:{addEventListener:(kind,fn)=>handlers[kind]=fn,skipWaiting:()=>Promise.resolve()},caches:{open:async()=>({addAll:async files=>cached.push(...files),add:async file=>cached.push(file)})}});
let installed;handlers.install({waitUntil:p=>installed=p});await installed;
for(const file of ['rocket-upgrades.webp','explosion-effects.webp']){
 assert(cached.includes('./'+file),'Offline install includes '+file);
 const data=readFileSync(new URL('../'+file,import.meta.url));
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
}
assert(!html.includes('setRemasterSkin'));
console.log('PASS: upgrade tier bounds, six effect progressions, all animation cells, WebP signatures and offline install');
