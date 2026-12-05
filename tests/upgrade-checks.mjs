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
const getCard=new Function('state','crosshairTier',`const MAX_ROCKET_SIZE=6;const formatExactNumber=String;${items}${shopState};return shopUpgradeState`)(player,()=>player.upgrades.crosshair);
for(const key of ['rocketSize','trailLength','missiles','crosshair']){
 assert(getCard(key,2).active);
 assert(getCard(key,1).past&&!getCard(key,1).enabled,'Earlier upgrade cannot be equipped');
 assert(getCard(key,3).enabled,'Only next tier is available');
 assert(!getCard(key,4).enabled,'Cannot skip a tier');
 player.coins=0;assert(!getCard(key,3).enabled);player.coins=1000;
}
console.log('PASS: distinct motion plans, increasing sprite detail and duration, trail fade progression, grid bounds, signatures and offline install');
const dynamics=html.slice(html.indexOf('function trailHash('),html.indexOf('function trailGlowSprite('));
const motion=new Function('trailVisualPlan',dynamics+'return {trailHash,trailEnvelope,trailMote}')(api.trailVisualPlan);
assert(motion.trailEnvelope(.3)>.9&&motion.trailEnvelope(.8)<.3);
assert.equal(motion.trailEnvelope(1),0);
for(let seed=0;seed<30;seed++){
 assert.equal(motion.trailHash(seed),motion.trailHash(seed));
 assert(motion.trailHash(seed)>=0&&motion.trailHash(seed)<1);
}
for(const style of ['blue','green','inferno']){
 const p={x:130,y:100,fromX:80,fromY:100,bx:-1,by:0,style,seed:42};
 const fresh=motion.trailMote(p,.1,1),old=motion.trailMote(p,.7,1);
 assert(Math.hypot(old.x-fresh.x,old.y-fresh.y)>5);
 assert(old.size<fresh.size);
}
const renderer=html.slice(html.indexOf('function renderRemaster(now)'),html.indexOf('initRemaster();',html.indexOf('function renderRemaster(now)')));
assert(renderer.indexOf('drawCircularBlast(c,b,p)')<renderer.indexOf('for(const o of state.objects)'));
assert(renderer.indexOf('renderTrailSample(c,p,now)')<renderer.indexOf('for(const o of state.objects)'));
assert(renderer.includes('renderThreatBackdrop(c,cx,cy,o.size,o.size)'));
console.log('PASS: deterministic trail motion, cooling/fading and FX behind live threats');
const explosionMotion=html.slice(html.indexOf('function explosionPalette('),html.indexOf('function paintExplosionFrame('));
const energy=new Function('trailHash','trailEnvelope',effects+explosionMotion+'return {explosionMote,explosionPalette}')(motion.trailHash,motion.trailEnvelope);
for(const style of styles){
 const first=energy.explosionMote(style,.2,4),later=energy.explosionMote(style,.7,4);
 assert(Math.hypot(first.x-later.x,first.y-later.y)>1,'Explosion fragments move');
 assert(later.size<first.size,'Explosion fragments shrink');
 assert.deepEqual(first,energy.explosionMote(style,.2,4),'Explosion motion deterministic');
}
const wide=energy.explosionMote('solar',.5,2),contracted=energy.explosionMote('solar',.94,2);
assert(Math.hypot(contracted.x,contracted.y)<Math.hypot(wide.x,wide.y),'Solar implosion contracts');
console.log('PASS: shared explosion energy motion and Solar implosion');

// Exercise actual flight updates so a slower rocket still emits trails and hits its target.
const flightState={upgrades:{rocketSize:1,trailLength:1},rockets:[],liteMode:false};
let trailSamples=0,hits=0;
const flightContext={state:flightState,remaster:{ctx:null},performance:{now:()=>1000},
  document:{createElement:()=>({style:{},remove(){this.removed=true}}),body:{contains:el=>!el.removed}},
  game:{appendChild(){}},viewportWidth:()=>360,viewportHeight:()=>640,
  rocketAppearanceTier:()=>flightState.upgrades.rocketSize,
  currentTrail:()=>({density:2}),createRocketTrailParticle:()=>trailSamples++,
  createExplosion:()=>hits++,applyBlastDamage(){},destroyObject:o=>{o.counted=true},specialUfoExplosion:()=>hits++};
vm.createContext(flightContext);
vm.runInContext(html.slice(html.indexOf('function rocketFontSize()'),html.indexOf('function prepareUfoForLevel()'))+
  html.slice(html.indexOf('function rocketFlightSpeed('),html.indexOf('function createRocketTrailParticle('))+
  html.slice(html.indexOf('function updateRockets('),html.indexOf('function destroyObject(')),flightContext);
for(let tier=1;tier<=6;tier++){
  flightState.upgrades.rocketSize=tier;const target={counted:false};
  flightContext.launchRocket(target,180,100);const r=flightState.rockets[0],start=r.y;
  flightContext.updateRockets(.2);
  assert.equal(start-r.y,(420+tier*15)*.2);
  assert(parseFloat(r.el.style.fontSize)<=36);
  for(let i=0;i<200&&flightState.rockets.length;i++)flightContext.updateRockets(.02);
  assert.equal(flightState.rockets.length,0);assert(target.counted);
}
assert.equal(hits,6);assert(trailSamples>100);
flightContext.launchRocket(null,180,100,true);assert.equal(flightState.rockets[0].speed,700);
console.log('PASS: six slower, compact rocket tiers keep trails and hit targets; UFO rocket uses reduced speed');

const swerve=new Function(html.slice(html.indexOf('function rocketSwerve('),html.indexOf('function rocketVisualPosition('))+';return rocketSwerve')();
const paths=[];
for(const seed of [.1,.5,.9]){
 const positions=[];
 for(const progress of [0,.2,.4,.6,.8,1]){
  const r={x:180,y:566-(400-14)*progress,tx:180,ty:166,arrival:14,curveSeed:seed};const p=swerve(r);
  assert(Number.isFinite(p.angle));assert(Math.hypot(p.x-r.x,p.y-r.y)<105);
  if(progress===0||progress===1){assert(Math.abs(p.x-r.x)<1e-8);assert(Math.abs(p.y-r.y)<1e-8);}
  positions.push(p.x);
 }paths.push(positions);
}
assert.notDeepEqual(paths[0],paths[1]);assert.notDeepEqual(paths[1],paths[2]);
console.log('PASS: varied, bounded rocket swerves taper to zero at launch and impact');

let previous=null,reversed=false;
for(let i=0;i<=1000;i++){const progress=i/1000,r={x:180,y:566-386*progress,tx:180,ty:166,arrival:14,curveSeed:.9},p=swerve(r);if(previous&&p.y>previous.y)reversed=true;if(previous){const turn=Math.atan2(Math.sin(p.angle-previous.angle),Math.cos(p.angle-previous.angle));assert(Math.abs(turn)<.15,'Circle tangent changes continuously');}previous=p;}
assert(reversed,'Some rocket routes make an actual loop before impact');
const arc=swerve({x:135,y:591.5,startX:180,startY:566,tx:90,ty:617,flightProgress:.5,arcHeight:110,curveSeed:.3});assert(arc.y<500,'Paopao shot visibly arcs above the launcher');
console.log('PASS: smooth loop headings and a clearly visible arcing approach to Paopao');
