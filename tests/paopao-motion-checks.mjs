import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const H=new Function(readFileSync(new URL('../habitat.js',import.meta.url),'utf8')+';return MeatHabitat')();
assert.equal(new Set(Array.from({length:4},(_,id)=>JSON.stringify(H.hopProfile({id})))).size,4,'Individual hop rhythms');
const food={id:1,x:260,y:636,fall:1,age:0,rotten:false,claimed:null,kind:'steak'};
for(const dt of [1/30,1/60])for(let id=0;id<4;id++){
 const h=H.makeState();H.sync(h,5);h.pets.forEach(p=>{p.nextActivity=Infinity;p.sleepUntil=999});const p=h.pets[id];p.sleepUntil=0;p.x=40;h.scraps=[{...food}];
 let prepare=false,flight=false,land=false,fractional=false,completed=false,previousHop=null;
 for(let i=0;i<100;i++){
  const oldX=p.x,oldAir=p.airY||0;H.tick(h,dt);assert.equal(p.y,632,'Ground baseline stays fixed');
  if(!oldAir&&!p.airY)assert.equal(p.x,oldX,'No grounded sliding');
  if(p.hop){const j=p.hop;assert(j.prepare<.14&&j.land<.24);assert(j.prepare+j.flight+j.land<.7,'Snappy bounce');
   prepare ||= j.t<j.prepare;flight ||= p.airY>0;land ||= p.hopPose>=9;fractional ||= p.hopPose%1!==0;
   if(j.t<j.prepare||j.t>=j.prepare+j.flight)assert.equal(p.airY,0);
  }
  if(previousHop&&!p.hop){completed=true;assert(p.restUntil>=h.time);break;}previousHop=p.hop;
 }
 assert(prepare&&flight&&land&&fractional&&completed,'Every phase remains readable at each frame rate');
}
const peaks=[];
for(let id=0;id<4;id++){
 let peak=-1,max=0;for(let t=0;t<8;t+=1/120){const p=H.performancePose({time:t},{id},'idle');assert(Math.abs(p.tilt)<.03);assert(p.stretch>.98&&p.stretch<1.02);if(p.blink>max){max=p.blink;peak=t;}}
 assert(max>.99);peaks.push(peak.toFixed(2));
 for(const pose of ['sleeping','crying','eating'])assert.deepEqual(H.performancePose({time:4},{id,reactAt:3.9},pose),{tilt:0,stretch:1,blink:0},'Stationary/meal poses are untouched');
}
assert.equal(new Set(peaks).size,4,'Blinks are staggered');
const h=H.makeState();H.sync(h,1);H.grab(h,0,1);H.drag(h,280,60);assert(Math.abs(h.pets[0].dragTilt)<=.12);H.release(h);
let groundedRebound=0,previousBounce=0;for(let i=0;i<600;i++){H.tick(h,.01,{lives:1});const p=h.pets[0];if(p.fall?.settle>0){assert.equal(p.y,632);assert.equal(p.airY,0);groundedRebound++;}if(p.fall)previousBounce=Math.max(previousBounce,p.fall.bounces);}
assert(groundedRebound>=9);assert.equal(previousBounce,3);assert(!h.pets[0].fall);
console.log('PASS: four snappy hop rhythms at 30/60 FPS; airborne-only travel; smooth fractional poses; staggered expressions; unchanged meal/sleep/cry poses; drag tilt and three compressed happy rebounds');
