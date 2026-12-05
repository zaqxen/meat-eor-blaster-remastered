import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const H=new Function(readFileSync(new URL('../habitat.js',import.meta.url),'utf8')+';return MeatHabitat')();let checks=0;const check=(v,s)=>{assert(v,s);checks++};const step=(h,n)=>{for(let i=0;i<n*100;i++)H.tick(h,.01)};
let h=H.makeState();H.sync(h);check(h.pets.every(p=>p.y===632),'Shared bottom baseline');h.pets[0].x=100;h.pets[2].x=100;H.tick(h,.01);check(Math.abs(h.pets[0].x-h.pets[2].x)<2,'Moving creatures may overlap');
H.grab(h,0,1);H.drag(h,300,500);check(h.pets[0].x===300&&h.pets[0].y===500,'Dragging reaches full screen and can pass others');H.release(h);
h=H.makeState();H.sync(h);let slept=false,jumped=false;for(let i=0;i<6000;i++){H.tick(h,.01);slept ||= h.pets.some(p=>p.sleepUntil>h.time);jumped ||= h.pets.some(p=>p.jumpUntil>h.time);}check(slept&&jumped,'Idle choices include sleep and jumping');
h=H.makeState();H.sync(h);const p=h.pets[0];p.sleepUntil=h.time+20;const x=p.x;step(h,19.9);check(p.x===x&&H.mood(h,p)==='sleeping','Sleep lasts twenty seconds');step(h,.2);check(H.mood(h,p)!=='sleeping','Sleep finishes after twenty seconds');
const food=(id,x)=>({id,x,y:636,endY:636,fall:1,age:0,rotten:false,claimed:null,kind:'steak'});
function chase(distance){const h=H.makeState();H.sync(h,1);h.pets[0].x=50;h.scraps=[food(10,50+distance)];for(let i=0;i<4;i++)H.tick(h,.1,{lives:1});return h.pets[0].x-50;}check(chase(200)>chase(25),'Distant food produces faster bounces');
h=H.makeState();H.sync(h);h.pets.forEach(p=>p.nextActivity=Infinity);h.scraps=[food(90,h.pets[0].x)];step(h,2.8);check(h.pets[0].chew>0&&h.eaten===0,'Food shove and chewing take time');step(h,.3);check(h.eaten===1&&h.pooped===0,'Swallow before poop');step(h,.6);check(h.pooped===1,'Meal ends with poop');step(h,3);check(h.poopCleaned===1,'Truck still cleans poop');
const before=h.time;H.tick(h,20,{visible:false});check(h.time===before,'No hidden-time accumulation');
console.log('PASS '+checks+' blob checks');

for(const [kind,count,fps] of [['fountain',12,10],['sleep',8,2.5],['bounce',18,18]]){assert.equal(new Set(Array.from({length:count},(_,i)=>H.loopFrame(kind,(i+.2)/fps))).size,count);assert.equal(H.loopFrame(kind,count/fps),0);}console.log('PASS: 12 fountain, 8 sleep and 18 bounce frames, all looping');

h=H.makeState();H.sync(h,1);h.scraps=[food(99,250)];let grounded=0,air=0,landed=0;for(let i=0;i<250;i++){const p=h.pets[0],x=p.x,wasAir=p.airY||0;H.tick(h,.01,{lives:1});if(!wasAir&&!p.airY){assert.equal(p.x,x,'No sliding while on the ground');grounded++;}else if(p.x!==x)air++;if(p.hopFrame>=10){assert.equal(p.airY,0,'Landing frames stay grounded');landed++;}}assert(grounded&&air&&landed);console.log('PASS: takeoff and landing stay fixed; only airborne phases translate');
h=H.makeState();H.sync(h,1);h.pets[0].hunger=100;const still=h.pets[0].x;step(h,2);assert.equal(h.pets[0].x,still);assert(!h.pets[0].hop);console.log('PASS: crying Paopao stays stationary');

for(let i=0;i<8;i++){const before=H.sleepBlend((i+1)/2.5-1e-5),after=H.sleepBlend((i+1)/2.5+1e-5);assert.equal(before.next,after.frame);assert(before.mix>.99999&&after.mix<.00001);}console.log('PASS: eight-frame sleep blends continuously, including last-to-first seam');

h=H.makeState();H.sync(h,1);H.grab(h,0,44);H.drag(h,180,-100);assert.equal(h.pets[0].y,40);assert(h.pets[0].lofted);H.release(h);let maxBounces=0,highestRebound=0;for(let i=0;i<600;i++){H.tick(h,.01,{lives:1});const p=h.pets[0];if(p.fall){maxBounces=Math.max(maxBounces,p.fall.bounces);assert.equal(H.mood(h,p),'happy');assert(p.lofted);if(p.fall.bounces)highestRebound=Math.max(highestRebound,632-p.y);}}assert.equal(maxBounces,3);assert(highestRebound>30);assert(!h.pets[0].fall);console.log('PASS: top-of-screen release falls happily, rebounds three times and settles');
h=H.makeState();H.sync(h,1);H.grab(h,0,45);H.drag(h,150,80);H.release(h);H.tick(h,.1,{lives:1});assert(H.grab(h,0,46));assert(!h.pets[0].fall);H.drag(h,220,100);assert.equal(h.pets[0].y,100);console.log('PASS: falling Paopao can be picked up again');

h=H.makeState();H.sync(h);h.pets.forEach(p=>p.sleepUntil=100);for(let i=0;i<3000;i++)H.tick(h,.01,{practice:true});assert(h.pets.every(p=>!p.sleepUntil));console.log('PASS: Paopao never sleep during target practice');
