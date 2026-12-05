import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const P=new Function(readFileSync(new URL('../paopao-visit.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../practice.js',import.meta.url),'utf8')+';return MeatPractice')();
const settings={missiles:2,speed:450,size:24,tier:2,trail:{id:'tiny',particleSize:2},length:2,radius:60,effect:{id:'simple'},life:()=>700,lite:false,blastLife:()=>1};
const pets=[{x:60,y:632,playUntil:0}],food=[];let m=P.make();m.next=999;P.toss(m,pets[0]);
const initial=m.targets[0].y;P.step(m,.05,{pets,settings,feed:o=>food.push(o)});assert(m.targets[0].y<initial,'Toss starts upward');
m.targets[0].x=180;m.targets[0].y=260;const before={...m.targets[0]};
assert.equal(P.fire(m,180,260,pets,settings),'target');assert.equal(P.fire(m,180,260,pets,settings),'target');assert.equal(P.fire(m,180,260,pets,settings),'limit');
P.step(m,.05,{pets,settings,feed:o=>food.push(o)});assert.equal(m.targets[0].y,before.y,'Tapped target freezes');
for(let i=0;i<100;i++)P.step(m,.02,{pets,settings,feed:o=>food.push(o)});
assert.equal(m.hits,1);assert.equal(food.length,1,'Multiple rockets feed each target only once');assert.equal(food[0].type,'meat');assert(m.trails.length<221);
m=P.make();m.next=999;let impacts=0;assert.equal(P.fire(m,60,617,pets,settings),'paopao');assert.equal(m.rockets.length,1);assert.equal(m.throws.length,0,'Retaliation waits for the actual rocket hit');assert.equal(P.fire(m,60,617,pets,settings),'paopao');assert.equal(m.rockets.length,2,'Multi-Missile permits a second Paopao shot');assert.equal(P.fire(m,60,617,pets,settings),'limit');
assert(pets[0].practiceTargeted);for(let i=0;i<120;i++)P.step(m,.05,{pets,settings,feed(){throw Error('Paopao is not food')},impact(){impacts++}});
assert.equal(impacts,1);assert(!pets[0].practiceTargeted);assert.equal(m.splats.length,3,'Impact triggers a three-object counterattack');assert.equal(m.hits,0);
for(let i=0;i<90;i++)P.step(m,.05,{pets,settings,feed(){}});assert.equal(m.splats.length,0,'Every splat clears after four seconds');
m=P.make();m.next=999;m.targets=[{x:180,y:260,size:40,frozen:true,shots:0,kind:'steak'},{x:200,y:260,size:40,frozen:true,shots:0,kind:'ham'}];P.fire(m,180,260,pets,settings);for(let i=0;i<100;i++)P.step(m,.02,{pets,settings,feed(){}});assert.equal(m.hits,2,'Equipped blast radius clears nearby targets');
assert.equal(P.fire(m,300,200,pets,settings),'miss');
m=P.make();for(let i=0;i<10;i++)P.toss(m,pets[0]);assert.equal(m.targets.length,5,'Target population bounded');
console.log('PASS: practice arcs, target lock, missile limits, blast splash, food exactly once, retaliation cooldown, splat expiry and bounded objects');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const guards=new Function('state',html.slice(html.indexOf('function restoreLevelCompleteIfNeeded()'),html.indexOf('function refreshViewportLayout()'))+
  html.slice(html.indexOf('function shouldPauseForViewportChange()'),html.indexOf('window.resumeAfterInterruption ='))+
  ';return {restoreLevelCompleteIfNeeded,shouldPauseForViewportChange,pauseForInterruption}')({practiceMode:true,running:true,nextReady:true});
assert.equal(guards.restoreLevelCompleteIfNeeded(),false);assert.equal(guards.shouldPauseForViewportChange(),false);guards.pauseForInterruption();
console.log('PASS: level-complete and interruption handlers keep practice isolated and paused');

m=P.make();let jumps=0;P.step(m,.05,{pets,settings,feed(){},jump(){jumps++}});assert.equal(jumps,1);assert.equal(m.targets.length,0,'Jump precedes target release');
for(let i=0;i<5;i++)P.step(m,.05,{pets,settings,feed(){},jump(){jumps++}});assert.equal(m.targets.length,1,'Target releases near the jump apex');
m=P.make();m.next=999;for(let i=0;i<1199;i++)P.step(m,.05,{pets,settings,feed(){},jump(){jumps++}});assert.equal(m.splats.length,0);assert.equal(m.throws.length,0,'No idle counterthrows before one minute');
for(let i=0;i<450;i++)P.step(m,.05,{pets,settings,feed(){},jump(){jumps++}});assert(m.splats.length>=8&&m.splats.length<=18,'Idle counterthrows build screen coverage within bounded limits');
m.targets=[{x:180,y:260,size:40,frozen:true,shots:0,kind:'steak'}];P.fire(m,180,260,pets,settings);for(let i=0;i<30;i++)P.step(m,.05,{pets,settings,feed(){},jump(){jumps++}});assert(m.time-m.lastHit<1);assert(m.splats.every(s=>s.life<=s.age+1.5),'A successful target hit clears built-up splats faster');
console.log('PASS: jump windup, release timing, one-minute impatience, escalating bounded splats and recovery on a target hit');
let seed=17;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const placements=Array.from({length:24},(_,n)=>P.splatPlacement(n,true,1,random));
assert(placements.every(p=>p.endX>=25&&p.endX<=335&&p.endY>=100&&p.endY<=555&&p.size>=245&&p.size<=345));
assert(Math.min(...placements.map(p=>p.endX))<70&&Math.max(...placements.map(p=>p.endX))>290);
assert(Math.min(...placements.map(p=>p.endY))<150&&Math.max(...placements.map(p=>p.endY))>460);
assert(new Set(placements.map(p=>p.size)).size>20);assert(new Set(placements.map(p=>p.rotation)).size>20);assert.equal(new Set(placements.map(p=>p.flip)).size,2);
assert.notEqual(placements[0].endX,placements[12].endX,'Repeated screen regions get fresh random placement');
console.log('PASS: varied splat positions, angles, sizes and flips still cover all screen regions');
for(const dt of [1/30,1/60])for(let i=0;i<3;i++){
 const high=P.make();high.next=999;high.serial=i;P.toss(high,{x:120,y:589});const target=high.targets[0];let peak=target.y;
 for(let frame=0;frame<240;frame++){P.step(high,dt,{pets:[],settings,feed(){}});peak=Math.min(peak,target.y);}
 assert(peak>=79&&peak<=97,'High toss reaches near the top while staying visible at 30 and 60 FPS');
}
console.log('PASS: tossed meat reaches the highest safe visible region at both frame rates');

const group=[{id:0,x:90,y:632},{id:1,x:130,y:632},{id:2,x:300,y:632}],affected=[];
m=P.make();m.next=999;P.fire(m,90,617,group,settings);for(let i=0;i<10;i++)P.step(m,.05,{pets:group,settings,feed(){},impact:p=>affected.push(p.id)});
assert.equal(affected.length,0,'Paopao rocket remains visible for a clear approach');assert.equal(m.rockets.length,1);assert(m.rockets[0].arcHeight>=95);
for(let i=0;i<10;i++)P.step(m,.05,{pets:group,settings,feed(){},impact:p=>affected.push(p.id)});
assert.deepEqual(affected,[0,1],'Only Paopao within equipped blast radius react');
assert.equal(m.retaliations.length,2,'Each affected Paopao prepares its own counterattack');
const projectile=()=>({x:50,y:590,endX:180,endY:250,size:290,rotation:0,flip:1,t:1.2});
m=P.make();m.next=999;m.throws=[projectile()];const view=P.throwView(m.throws[0]),interceptFood=[];
assert.equal(P.fire(m,view.x,view.y,[],settings),'incoming');const locked=m.throws[0].t;
P.step(m,.05,{pets:[],settings,feed:o=>interceptFood.push(o)});assert.equal(m.throws[0].t,locked,'Incoming object waits for the launched rocket');
for(let i=0;i<80;i++)P.step(m,.05,{pets:[],settings,feed:o=>interceptFood.push(o)});
assert.equal(m.splats.length,0);assert.equal(m.throws.length,0);assert.equal(interceptFood.length,1);assert.equal(interceptFood[0].visualType,'meatball');
m=P.make();m.next=999;m.throws=[{...projectile(),t:0}];for(let i=0;i<40;i++)P.step(m,.05,{pets:[],settings,feed(){}});assert.equal(m.splats.length,0,'There is more than two seconds to intercept');for(let i=0;i<10;i++)P.step(m,.05,{pets:[],settings,feed(){}});assert.equal(m.splats.length,1,'Unintercepted object eventually splats');
console.log('PASS: visible arcing Paopao shots, blast-radius group retaliation and interceptable incoming objects');

for(let missiles=1;missiles<=4;missiles++){
 const range=P.make(),pair=[{x:60,y:632},{x:300,y:632}],equipped={...settings,missiles,tier:6,size:36,length:7,radius:128,trail:{id:'inferno',particleSize:6},effect:{id:'ultimate'}};range.next=999;
 for(const p of pair){for(let n=0;n<missiles;n++)assert.equal(P.fire(range,p.x,617,pair,equipped),'paopao');assert.equal(P.fire(range,p.x,617,pair,equipped),'limit');}
 assert.equal(range.rockets.length,missiles*2,'Multi-Missile allowance is per Paopao, not global');
 assert(range.rockets.every(r=>r.tier===6&&r.size===36&&r.length===7&&r.radius===128&&r.trail.id==='inferno'&&r.effect.id==='ultimate'));
 for(let i=0;i<25;i++)P.step(range,.05,{pets:pair,settings:equipped,feed(){}});
 assert.equal(range.rockets.length,0);range.throws=[];
 assert.equal(P.fire(range,60,617,pair,equipped),'paopao','Allowance returns when the previous rockets finish');
}
console.log('PASS: all four Multi-Missile levels apply per Paopao with equipped size, blast radius, trail and effect');
