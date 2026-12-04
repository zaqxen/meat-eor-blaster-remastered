import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../habitat.js',import.meta.url),'utf8');
const H=new Function(source+';return MeatHabitat')();
let checks=0;const check=(ok,label)=>{assert(ok,label);checks++};
const step=(h,seconds,options={})=>{for(let i=0;i<Math.round(seconds*100);i++)H.tick(h,.01,options)};
const scrap=(id,x,{rotten=true,age=9,fall=1}={})=>({id,x,y:616,startX:x,startY:120,endX:x,endY:616,fall,fallLife:1,age,rotten,claimed:null,kind:'steak'});
let h=H.makeState();H.sync(h,5);check(h.pets.length===4,'Healthy habitat has four creatures');H.sync(h,1);check(h.pets.length===1,'Critical life feedback reduces population');H.sync(h,12,true);check(h.pets.length===2,'Lite population bounded');
const meat={type:'meat',x:70,y:180,size:42,visualType:'chicken'};
check(H.emit(h,{...meat,type:'bomb'})===0,'Bombs never become food');check(H.emit(h,{...meat,type:'ufo'})===0,'UFOs never become food');
for(let i=0;i<20;i++)H.emit(h,meat);check(h.scraps.length===8,'Debris bounded');const ids=h.scraps.map(s=>s.id);H.emit(h,meat);assert.deepEqual(h.scraps.map(s=>s.id),ids);checks++;
for(const s of h.scraps)check(s.endX>=16&&s.endX<=128,'Food avoids launcher');
const lite=H.makeState();for(let i=0;i<20;i++)H.emit(lite,meat,true);check(lite.scraps.length===4,'Lite debris bounded');
// Falling crumbs reach the ground before they can be eaten or begin rotting.
h=H.makeState();H.emit(h,meat);step(h,.2);check(h.scraps.every(s=>s.fall<1&&s.age===0),'Airborne scraps do not rot');step(h,2);check(h.pets.some(p=>p.meal)||h.eaten>0||h.scraps.some(s=>s.fall===1),'Actual falling scraps land before a meal');
// A meal resets that creature's hunger; food is consumed only once.
h=H.makeState();H.sync(h,5);h.pets.forEach(p=>{p.hunger=91;p.restUntil=Infinity});const p=h.pets[0];p.restUntil=0;h.scraps=[scrap(1,p.x,{rotten:false,age:0})];step(h,2.8);
check(h.eaten===0&&h.pooped===0&&p.chew>0,'Chewing takes time before swallow or poop');step(h,.3);check(h.eaten===1&&h.pooped===0,'Swallow precedes poop');step(h,.7);
check(h.eaten===1&&h.scraps.length===0&&h.pooped===1,'One meal produces one poop after swallowing');check(p.hunger<1,'Swallowing restores happiness');check(h.pets[1].hunger>90,'Other hungry creatures still need food');
check(h.waste.length===1,'Poop lands on the ground');step(h,2);check(h.poopCleaned===1&&h.waste.length===0,'Truck scoops and cleans poop');
// A pause keeps the cosmetic clock alive; hiding the page does not.
h=H.makeState();step(h,46,{paused:true});check(h.pets.every(p=>H.mood(h,p)==='hungry'),'Paused creatures ask to be fed');step(h,45,{paused:true});check(h.pets.every(p=>H.mood(h,p)==='crying'),'Prolonged hunger produces tears');const time=h.time,hunger=h.pets[0].hunger;step(h,100,{visible:false});check(h.time===time&&h.pets[0].hunger===hunger,'Hidden time never accumulates');step(h,2,{running:false});check(h.pets[0].hunger===hunger,'Title/end screens add no hunger');
// Drag bounds, ownership and cancellation are independent of gameplay.
check(H.grab(h,0,11),'Grab starts');check(!H.grab(h,1,12),'Second pointer cannot steal held creature');H.drag(h,999,-20);check(h.pets[0].x<=128&&h.pets[0].x>=16&&h.pets[0].y===579&&Math.abs(h.pets[0].x-h.pets[2].x)>=46,'Drag stays in habitat without overlapping its neighbor');H.release(h);check(!h.drag&&H.mood(h,h.pets[0])==='happy','Release restores a happy creature');H.grab(h,3,12);H.sync(h,1);check(!h.drag,'Removed creature cannot stay captured');
h=H.makeState();H.sync(h,5);h.scraps=[scrap(2,270,{rotten:false,age:0})];h.scraps[0].claimed=3;H.sync(h,5,true);check(h.scraps[0].claimed===null,'Lite reduction releases food claims');
// Fast single-truck cleanup, and no false all-clean smile while fresh food remains.
h=H.makeState();h.scraps=[scrap(1,100)];H.tick(h,.01);check(h.trucks.length===1,'One rotten scrap calls one truck');step(h,1.9);check(!h.trucks.length&&h.cleanCount===1&&h.smiles===1,'Single cleanup and celebration finish within two seconds');
h=H.makeState();H.sync(h,5);h.pets.forEach(p=>p.restUntil=Infinity);h.scraps=[scrap(1,100),scrap(2,120,{rotten:false,age:0})];step(h,1.9);check(h.cleanCount===1&&h.smiles===0&&h.scraps.length===1,'Fresh food prevents all-clean smile');
// Heavy buildup divides work between opposing trucks without duplicate collections.
h=H.makeState();h.scraps=Array.from({length:8},(_,i)=>scrap(i+1,20+i*43));H.tick(h,.01);check(h.trucks.length===2&&h.trucks[0].dir===1&&h.trucks[1].dir===-1,'Heavy cleanup enters from both sides');
const a=h.trucks[0].targets,b=h.trucks[1].targets;check(!a.some(id=>b.includes(id)),'Truck assignments do not overlap');step(h,1.9);check(h.cleanCount===8&&h.scraps.length===0&&h.trucks.length===0,'Both trucks clear every scrap quickly');check(h.smiles>0,'Empty ground earns a big smile');
// Ground age causes rot; creatures do not consume rotten food.
h=H.makeState();H.sync(h,1);h.pets[0].restUntil=Infinity;h.scraps=[scrap(1,280,{rotten:false,age:7.95})];step(h,.1);check(h.scraps[0].rotten&&h.trucks.length===1&&h.eaten===0,'Uneaten scraps rot before collection');
// This subsystem must not advance the game's random sequence.
const random=Math.random;Math.random=()=>{throw Error('Habitat consumed gameplay RNG')};try{h=H.makeState();H.emit(h,meat);step(h,12);checks++;}finally{Math.random=random;}
h=H.makeState();H.sync(h,5);h.pets.forEach(p=>p.hunger=91);const still=h.pets.map(p=>[p.x,p.y]);step(h,5);assert.deepEqual(h.pets.map(p=>[p.x,p.y]),still);checks++;check(h.pets.every(p=>!p.moving),'Crying creatures stay planted');
check(new Set(Array.from({length:12},(_,i)=>H.cycleFrame('idle',i*2,0))).size===12,'All twelve walking frames reachable');check(new Set(Array.from({length:12},(_,i)=>H.cycleFrame('crying',0,i/10))).size===12,'All twelve crying frames reachable');
h.scraps=[scrap(9,120,{rotten:false,age:0})];H.tick(h,.1);check(h.pets.some(p=>p.target===9&&H.mood(h,p)!=='crying'),'Fresh food turns tears into food-seeking');
h=H.makeState();H.sync(h,5);for(let i=0;i<2000;i++){H.tick(h,.05);for(const side of [0,1]){const pets=h.pets.filter(p=>p.side===side);assert(Math.abs(pets[0].x-pets[1].x)>=46-1e-8);}}checks++;check(h.pets.every(p=>H.mood(h,p)==='crying'),'Long idle ends in separated stationary crying');
check(new Set(Array.from({length:12},(_,i)=>H.mealFrame(i/10).frame)).size===12,'Twelve chewing frames reachable');check(new Set(Array.from({length:12},(_,i)=>H.mealFrame(2.4+i/10).frame)).size===12,'Twelve swallow/relief frames reachable');
h=H.makeState();H.sync(h,5);h.scraps=[scrap(3,h.pets[0].x,{rotten:false,age:0})];step(h,.5);const elapsed=h.pets[0].mealElapsed;H.grab(h,0,77);step(h,1);check(h.pets[0].mealElapsed===elapsed,'Picking up a creature suspends its meal');H.release(h);step(h,3.3);check(h.eaten===1&&h.pooped===1,'Released creature completes swallow and poop exactly once');
h=H.makeState();H.sync(h,5);h.pets.forEach(p=>p.restUntil=Infinity);h.scraps=[scrap(1,100),scrap(2,120,{rotten:false,age:0})];H.tick(h,.01);let sawPickup=false;for(let i=0;i<200;i++){H.tick(h,.01);if(h.pickups.length)sawPickup=true;}check(sawPickup,'Waste visibly travels into the truck bin');check(h.smiles===0,'No all-clean smile while edible food remains');
// Ground distance, not elapsed time, controls the gait at both slow and fast speeds.
for(const food of [false,true]){h=H.makeState();H.sync(h,1);if(food)h.scraps=[scrap(1,125,{rotten:false,age:0})];let traveled=0;for(let i=0;i<40;i++){const x=h.pets[0].x;H.tick(h,.025,{lives:1});traveled+=Math.abs(h.pets[0].x-x);}check(Math.abs((h.pets[0].walkDistance||0)-traveled%24)<1e-7,'Recorded gait matches measured ground travel');check(H.cycleFrame('idle',h.pets[0].walkDistance,0)===H.cycleFrame('idle',h.pets[0].walkDistance,999),'Wall time cannot advance footsteps');}
const fast=h,phase=fast.pets[0].walkDistance;fast.scraps=[];fast.pets[0].target=null;fast.pets[0].restUntil=Infinity;step(fast,3,{lives:1});check(fast.pets[0].walkDistance===phase&&!fast.pets[0].moving,'Stopping holds the current step instead of resetting');
fast.pets[0].restUntil=0;fast.scraps=[scrap(4,20,{rotten:false,age:0})];const from=fast.pets[0].x;H.tick(fast,.05,{lives:1});check(fast.pets[0].dir===-1&&Math.abs(fast.pets[0].walkDistance-(phase+Math.abs(fast.pets[0].x-from))%24)<1e-7,'Turning preserves gait phase and measures real travel');
H.grab(fast,0,19);const carriedPhase=fast.pets[0].walkDistance;H.drag(fast,120,590);step(fast,.5,{lives:1});check(fast.pets[0].walkDistance===carriedPhase,'Being carried does not animate walking');
h=H.makeState();H.sync(h,5);h.nextId=100;h.waste=Array.from({length:4},(_,i)=>({...scrap(i+1,20+i*25),kind:'poop',born:-1}));h.pets[0].poopPending=true;H.tick(h,.1);check(h.waste.length<=4&&h.pets[0].poopPending,'Full waste capacity safely defers poop');step(h,4);check(!h.pets[0].poopPending&&h.pooped===1&&h.poopCleaned===5,'Deferred poop is created and collected once space becomes free');
const noCanvas={getContext(){throw Error('No Canvas')},hidden:false};const fallback=new Function('document',source+';return MeatHabitat')({getElementById:id=>id==='habitatCanvas'?noCanvas:{}}).attach({game:{},state:{lives:5}});fallback.sync();fallback.reset();check(noCanvas.hidden&&fallback.emit(meat)===0,'Unavailable Canvas leaves gameplay fallback usable');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
check(html.includes('if(reward)scavengers.emit(obj)'),'Only confirmed rewarded destruction emits scraps');check(html.includes('data-habitat-pause'),'Only actual Pause exposes play handles');check(sw.includes('"./habitat.js"'),'Habitat included in offline install');
console.log(`PASS: ${checks} habitat checks: meals, rot, fast trucks, true smiles, hunger, hidden time, drag spacing, twelve-frame cycles, stationary crying, Lite and RNG isolation`);
