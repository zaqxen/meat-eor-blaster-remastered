import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const hash=html.slice(html.indexOf('function trailHash('),html.indexOf('function trailEnvelope('));
const code=html.slice(html.indexOf('function meteorVelocity('),html.indexOf('function renderThreatBackdrop('));
const api=new Function(hash+code+'return {meteorVelocity,meteorTrailMetrics,recordUfoWake}')();
for(const level of [1,3,4,8,12,25])for(const x of [9,80,150,250,309])for(const speed of [70,150,320]){
 const v=api.meteorVelocity(speed,level,13,x,42);
 assert.equal(v.vy,speed,'Vertical fall timing preserved');
 if(level<4)assert.equal(v.vx,0);else assert(Math.abs(v.vx)>0);
 const end=x+v.vx*((640-70-42+70)/speed);
 assert(end>=9-1e-6&&end<=309+1e-6,'Diagonal stays inside logical playfield');
}
const slow=api.meteorTrailMetrics({speed:70,vx:0,size:42});
const fast=api.meteorTrailMetrics({speed:300,vx:40,size:42});
assert(fast.length>slow.length&&fast.length<=155);
assert(Math.cos(fast.angle)*40+Math.sin(fast.angle)*300<0,'Tail points against actual motion');
assert(api.meteorTrailMetrics({speed:300,size:42,frozen:true}).length<fast.length);
const ufo={x:0,y:100};
for(let i=0;i<200;i++){ufo.x+=2;api.recordUfoWake(ufo,1/60)}
assert(ufo.wakeHistory.length>2&&ufo.wakeHistory.length<=14);
assert(ufo.wakeHistory.every(p=>ufo.wakeClock-p.t<.65));
const data=html.slice(html.indexOf('const explosionEffects ='),html.indexOf('const state ='));
const shop=html.slice(html.indexOf('function shopUpgradeState('),html.indexOf('function shopPreviewCanvas('));
const player={level:1,coins:0,upgrades:{rocketSize:1,trailLength:1,missiles:1,crosshair:1}};
const tags=new Function('state',`const MAX_ROCKET_SIZE=6;const crosshairTier=()=>1;const formatExactNumber=String;${data}${shop};return {shopChoiceRequirements,shopUpgradeState,rocketTrails,explosionEffects}`)(player);
assert.deepEqual(tags.shopChoiceRequirements(tags.rocketTrails[1],'trail'),['Unlock: Level 2','Unlock: Trail Length 2','Need 35 more credits']);
assert.deepEqual(tags.shopChoiceRequirements(tags.explosionEffects[3],'effect'),['Unlock: Level 5','Unlock: Rocket Size 3','Need 110 more credits']);
assert(tags.shopUpgradeState('missiles',2).requirements.includes('Unlock: Level 4'));
assert(tags.shopUpgradeState('rocketSize',3).requirements.includes('Upgrade Tier 2 first'));
player.level=12;player.coins=1000;player.upgrades.rocketSize=6;player.upgrades.trailLength=7;
assert.deepEqual(tags.shopChoiceRequirements(tags.rocketTrails[3],'trail'),[]);
const actions=[];const ui=Object.fromEntries(['devInfoBtn','shopBtn','pauseBtn'].map(k=>[k,{click:()=>actions.push(k)}]));
const taps=html.slice(html.indexOf('function handleRemasterHudTap('),html.indexOf('function renderRemasterWorld('));
const tap=new Function('ui',taps+'return handleRemasterHudTap')(ui);
for(const x of [276,305,338])assert.equal(tap(x,24),true);
assert.deepEqual(actions,['devInfoBtn','shopBtn','pauseBtn']);
assert.equal(tap(305,60),false);
console.log('PASS: diagonal bounds/timing, speed-based tails, bounded UFO history, readable requirements and HUD actions');
