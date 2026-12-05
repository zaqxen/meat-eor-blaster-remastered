import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('paopao-visit.js',root),'utf8')+'\n'+readFileSync(new URL('practice.js',root),'utf8');
const {P,V}=new Function(source+';return {P:MeatPractice,V:PaopaoVisit}')();
const settings={missiles:4,speed:450,size:24,tier:2,trail:{id:'tiny',particleSize:2},length:2,radius:60,effect:{id:'simple'},life:()=>700,lite:false,blastLife:()=>1};
const meta=JSON.parse(readFileSync(new URL('paopao-visit-art.json',root),'utf8')).sequences;
assert.equal(Object.values(meta).reduce((n,s)=>n+s.count,0),26);
for(const s of Object.values(meta)){
 assert.equal(s.frames.length,s.count);assert(readFileSync(new URL(s.file,root)).length>10000);
 for(const [x,y,w,h] of s.frames)assert(x>=0&&y>=0&&w>2&&h>2&&x+w<=s.width&&y+h<=s.height);
}
for(const dt of [1/30,1/60]){
 const pets=[{id:0,x:60,y:632,hunger:100},{id:1,x:300,y:632,hunger:100}],m=P.make();m.next=999;
 assert.equal(P.fire(m,200,300,pets,settings),'miss');assert.equal(m.paopaoHits,0);
 for(let hit=1;hit<=30;hit++){
  m.throws=[];m.windups=[];m.retaliations=[];pets[0].practiceCounterUntil=0;
  assert.equal(P.fire(m,60,617,pets,settings),'paopao');assert.equal(m.paopaoHits,hit-1,'Tap is not an impact');
  for(let i=0;i<100&&m.paopaoHits<hit;i++)P.step(m,dt,{pets,settings,feed(){}});
  assert.equal(m.paopaoHits,hit);if(hit<30)assert.equal(m.screenVisit,null);
  if(hit<24)assert(!pets[0].practiceIrritation,'No warning for early hits');
  if(hit>=24&&hit<30)assert.equal(pets[0].practiceIrritation,(hit-23)/6,'Warning strengthens over final six impacts');
 }
 assert.equal(m.visitCount,1);assert(V.busy(m));assert(pets[0].practiceVisit);
 assert.equal(P.fire(m,60,617,pets,settings),'cinematic');const frozen=m.time;
 m.throws.push({t:0});m.splats.push({age:0,life:16});m.retaliations.push({pet:pets[1],left:3});
 const seen=new Set();let sawContact=false,sawSilly=false;
 while(V.busy(m)){
  const p=V.pose(m.screenVisit);seen.add(p.stage);
  assert.equal(m.time,frozen,'Practice and impatience clocks freeze');
  if(m.screenVisit.elapsed<V.PUNCH)assert.equal(p.crack,0,'No crack before contact');
  if(p.crack>0)sawContact=true;
  if(p.stage==='silly'){sawSilly=true;assert.equal(p.sequence,'silly-tongue-squint');}
  P.step(m,dt,{pets,settings,feed(){}});
 }
 assert(sawContact&&sawSilly);assert.equal(seen.size,V.stages.length);
 assert.equal(m.screenVisit,null,'Screen and input lock clear immediately when the cracks finish fading');assert(pets.every(p=>!p.practiceVisit&&!p.practiceIrritation&&p.hunger===0&&!p.practiceCounterUntil&&!p.fall&&p.y===632));
 for(const key of ['throws','splats','retaliations','rockets','trails','blasts'])assert.equal(m[key].length,0,key+' clears');
 assert(m.time-m.lastHit<.06);
 assert.equal(m.paopaoHits,30);
 for(let i=0;i<30;i++)V.record(m,pets[1]);assert.equal(m.visitCount,2);assert.equal(m.screenVisit.pet,pets[1]);V.cancel(m);assert(!pets[1].practiceVisit);
}
for(let t=0;t<V.DURATION;t+=1/120){
 const p=V.pose({elapsed:t}),s=meta[p.sequence],f=V.samplePose(p,s);
 assert(Number.isFinite(p.offsetX+p.offsetY+p.alpha));assert(f.a>=0&&f.b<s.count&&f.weight>=0&&f.weight<=1);
}
for(const t of [2.79999,2.8,2.80001,2.99999,3,3.00001]){
 const p=V.pose({elapsed:t}),f=V.sample(p.frame,24,true);assert(f.a>=0&&f.b<24);
}
assert.equal(V.sample(23.75,24,true).b,0,'Loop blends last frame into first');
assert.equal(V.pose({elapsed:1.45}).alpha,0,'Face is completely gone before incoming fist');
assert.equal(V.pose({elapsed:1.45}).backdrop,1,'The pre-punch beat is fully black');
assert(V.pose({elapsed:1.325}).alpha<1&&V.pose({elapsed:1.325}).alpha>0,'Face fades over black');
for(let t=0;t<V.DURATION;t+=.01){const p=V.pose({elapsed:t});assert.equal(p.offsetX,0);assert.equal(p.offsetY,0,'No sliding at either transition');}
assert(V.pose({elapsed:V.PUNCH+.03}).frame>=9,'Huge contact frame at the crack');
const fistMeta=meta['incoming-punch'];
assert(V.samplePose(V.pose({elapsed:V.PUNCH-.001}),fistMeta).a<3,'Contact art never appears before the hit');
assert.equal(V.samplePose(V.pose({elapsed:V.PUNCH+.01}),fistMeta).a,3,'Full-screen impact uses the sharp contact key pose');
assert.equal(V.samplePose(V.pose({elapsed:V.PUNCH+.01}),fistMeta).weight,0,'Punch keys stay crisp rather than dissolving');
assert(V.DURATION<=5,'Whole highlight stays short');assert(V.PUNCH<2,'Punch arrives promptly');
const deferred=P.make(),pet={x:60,y:632};let ready=false;deferred.visitArtReady=()=>ready;
for(let i=0;i<30;i++)V.record(deferred,pet);assert(!V.busy(deferred));assert.equal(deferred.visitPending,1);
V.tick(deferred,.05,[pet]);assert(!deferred.screenVisit);ready=true;V.tick(deferred,.05,[pet]);assert(V.busy(deferred));
const group=P.make(),near=[{x:60,y:632},{x:90,y:632}];group.next=999;P.fire(group,60,617,near,settings);for(let i=0;i<40;i++)P.step(group,.03,{pets:near,settings,feed(){}});assert.equal(group.paopaoHits,1,'One splash blast counts once');
const end=P.make(),endPet={x:60,y:632};for(let i=0;i<30;i++)V.record(end,endPet);
end.screenVisit.elapsed=V.DURATION-.2;assert(V.busy(end),'Input remains locked during final fade');assert(!V.pose(end.screenVisit).visible,'Only cracks remain at the end');assert(V.pose(end.screenVisit).crack>0);
V.tick(end,.21,[endPet]);assert(!end.screenVisit&&!V.busy(end));assert.equal(V.pose({elapsed:V.DURATION}).crack,0);
const warning=P.make(),first={x:60,y:632},second={x:90,y:632};for(let i=0;i<24;i++)V.record(warning,first);V.record(warning,second);assert.equal(first.practiceIrritation,0);assert(second.practiceIrritation>0);V.cancel(warning);assert.equal(second.practiceIrritation,0,'Leaving practice clears warning');
console.log('PASS: actual 30-hit trigger at 30/60 FPS; progressive irritation at hits 24-29; lock through crack fade; immediate clean return; 26 anime frames and smooth loop; calm reset and repeat milestone');

