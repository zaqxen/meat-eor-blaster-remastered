import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function rocketAppearanceTier('),html.indexOf('function loadUpgradeArt('));
const effects=html.slice(html.indexOf('const explosionEffects ='),html.indexOf('const rocketTrails ='));
const trails=html.slice(html.indexOf('const rocketTrails ='),html.indexOf('const upgradeItems ='));
const api=new Function('state',`const MAX_ROCKET_SIZE=6;${effects}${trails}${source};return {rocketAppearanceTier,upgradeEffectPlan,explosionVisualPlan,trailVisualPlan,trailLifetime,rocketTrails,crosshairTier,crosshairFrame}`)({upgrades:{rocketSize:4}});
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
let frames=0,sparks=-1,life=0;
for(const id of ['starter',...styles]){
 const plan=api.explosionVisualPlan(id);
 assert(plan.frames>frames&&plan.sparks>sparks&&plan.life>life,'Each effect adds detail, frames and duration');
 frames=plan.frames;sparks=plan.sparks;life=plan.life;
}
assert.deepEqual(styles.map(id=>api.explosionVisualPlan(id).kind),['spark','burst','collision','spiral','implosion','nova']);
assert(api.explosionVisualPlan('ultimate').life>=3000);
assert.equal(api.explosionVisualPlan('starter').kind,'smoke');
assert.equal(api.crosshairTier(),1,'Missing upgrade defaults to first crosshair');
assert.equal(api.crosshairTier(99),6);
for(let tier=1;tier<=4;tier++)assert.equal(api.crosshairFrame(tier,1200),0);
for(const tier of [5,6]){
 assert.notEqual(api.crosshairFrame(tier,220),api.crosshairFrame(tier,440));
 assert.equal(api.crosshairFrame(tier,220,true),0);
 assert.equal(api.crosshairFrame(tier,220,false,true),0);
}
let strands=0;
for(const trail of api.rocketTrails){
 const plan=api.trailVisualPlan(trail.id);assert(plan.strands>strands);strands=plan.strands;
 for(const lite of [false,true])for(let length=1;length<7;length++)assert(api.trailLifetime(trail,length+1,lite)>api.trailLifetime(trail,length,lite));
}
for(const id of ['starter',...styles])assert.equal(api.explosionVisualPlan(id).rings,0,'All decorative blast rings removed');
const items=html.slice(html.indexOf('const upgradeItems ='),html.indexOf('const state ='));
const shopState=html.slice(html.indexOf('function shopUpgradeState('),html.indexOf('function shopPreviewCanvas('));
const player={level:12,coins:1000,upgrades:{rocketSize:2,trailLength:2,missiles:2,crosshair:2}};
const getCard=new Function('state','crosshairTier',`const MAX_ROCKET_SIZE=6;${items}${shopState};return shopUpgradeState`)(player,()=>player.upgrades.crosshair);
for(const key of ['rocketSize','trailLength','missiles','crosshair']){
 assert(getCard(key,2).active);
 assert(getCard(key,1).past&&!getCard(key,1).enabled,'Earlier upgrade cannot be equipped');
 assert(getCard(key,3).enabled,'Only next tier is available');
 assert(!getCard(key,4).enabled,'Cannot skip a tier');
 player.coins=0;assert(!getCard(key,3).enabled);player.coins=1000;
}
console.log('PASS: distinct motion plans, increasing sprite detail and duration, trail fade progression, grid bounds, signatures and offline install');
