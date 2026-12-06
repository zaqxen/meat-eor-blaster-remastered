/* Cosmetic ground habitat. Its clock and deterministic movement never use combat RNG. */
const MeatHabitat = (() => {
  const LIMITS=Object.freeze({pets:4,scraps:8,waste:4,pickups:12,trucks:2,rot:8,hungry:45,crying:90,meal:3.6,swallow:3,walkCycleDistance:24});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  const laneX=(x,side)=>clamp(x,18,342);
  const CRITTER_GAP=46;
  const isCrying=p=>p.hunger>=LIMITS.crying&&!p.target&&!p.chew;
  function recordWalk(p,distance,allowed=true){
    p.moving=allowed&&distance>1e-5;
    if(p.moving){p.walkDistance=((p.walkDistance||0)+distance)%LIMITS.walkCycleDistance;p.hasWalked=true;}
  }
  const HOP_PROFILES=Object.freeze([
    Object.freeze({prepare:.085,flight:.30,land:.13,height:11,pause:.07}),
    Object.freeze({prepare:.12,flight:.35,land:.16,height:9,pause:.15}),
    Object.freeze({prepare:.10,flight:.32,land:.14,height:12,pause:.11}),
    Object.freeze({prepare:.08,flight:.28,land:.12,height:13,pause:.08})
  ]);
  const hopProfile=p=>HOP_PROFILES[(p.id||0)%HOP_PROFILES.length];
  function startHop(p,destination,distant=false){
    if(p.hop)return;const style=hopProfile(p);
    p.hop={start:p.x,end:laneX(destination),t:0,prepare:style.prepare,flight:style.flight*(distant?.82:1),land:style.land,height:style.height+(distant?3:0)};
    p.hopFrame=0;p.hopPose=0;p.airY=0;
  }
  function advanceHop(p,dt,time){
    const j=p.hop;j.t+=dt;const prepare=j.prepare??.14,land=j.land??.24,u=clamp((j.t-prepare)/j.flight,0,1);
    p.x=j.start+(j.end-j.start)*u;p.airY=4*j.height*u*(1-u);
    if(j.t<prepare)p.hopPose=2*clamp(j.t/prepare,0,1);
    else if(j.t<prepare+j.flight)p.hopPose=3+5*u;
    else {const settle=clamp((j.t-prepare-j.flight)/land,0,1);p.hopPose=9+2*(1-(1-settle)**2);}
    p.hopFrame=Math.floor(p.hopPose);
    if(j.t>=prepare+j.flight+land){p.hop=null;p.airY=0;p.hopFrame=0;p.hopPose=0;p.restUntil=Math.max(p.restUntil||0,time+hopProfile(p).pause);}
  }
  function fallStep(p,dt,time){
    const f=p.fall;
    if(f.settle>0){f.settle=Math.max(0,f.settle-dt);p.y=632;p.hopPose=9+2*(1-f.settle/.065);p.hopFrame=Math.floor(p.hopPose);return;}
    p.y=Math.min(632,p.y+f.vy*dt+750*dt*dt);f.vy+=1500*dt;p.hopFrame=f.vy<0?5:8;p.hopPose=p.hopFrame;
    if(p.y>=632){f.bounces++;p.hopFrame=9;p.hopPose=9;if(f.bounces<=3){f.vy=-Math.min(900,Math.max(120,Math.abs(f.vy)*.5));f.settle=.065;}else{p.fall=null;p.frontUntil=time+.7;p.playUntil=time+1.2;p.restUntil=time+1.2;}}
  }
  function separate(h){} // Moving blobs may pass through one another.
  function makeState(){return {time:0,nextId:1,pets:[],scraps:[],waste:[],pickups:[],trucks:[],pointer:null,drag:null,cleanCount:0,poopCleaned:0,pooped:0,eaten:0,smiles:0,dispatches:0};}
  function sync(h,lives=5,lite=false){
    const natural=Math.min(lite?2:LIMITS.pets,lives<=1?1:lives<=3?2:4),count=Math.max(natural,...h.pets.filter(p=>p.lofted).map(p=>p.id+1));
    while(h.pets.length<count){const id=h.pets.length,side=id%2;h.pets.push({id,side,x:side?246+Math.floor(id/2)*64:38+Math.floor(id/2)*65,y:632,nextActivity:8+hash(id+4)*12,dir:side?-1:1,hunger:0,chew:0,target:null,playUntil:0});}
    if(h.pets.length>count){if(h.drag&&h.drag.pet>=count)h.drag=null;for(const s of h.scraps)if(s.claimed>=count)s.claimed=null;h.pets.length=count;}
    separate(h);
  }
  function emit(h,obj,lite=false){
    if(!obj||obj.type!=='meat')return 0;
    const limit=lite?4:LIMITS.scraps,amount=lite?1:2;let added=0;
    for(let i=0;i<amount&&h.scraps.length<limit;i++){
      const id=h.nextId++,side=(obj.x+obj.size/2<180)?0:1;
      const endX=laneX(obj.x+obj.size/2+(hash(id)*2-1)*52,side);
      const startY=clamp(obj.y+obj.size/2,62,580);
      h.scraps.push({id,x:obj.x+obj.size/2,y:startY,startX:obj.x+obj.size/2,startY,endX,endY:636,fall:0,fallLife:.55+(610-startY)/700,age:0,rotten:false,claimed:null,kind:obj.visualType||'steak'});added++;
    }
    return added;
  }
  const groundScraps=h=>h.scraps.filter(s=>s.fall>=1).concat(h.waste);
  function dropPoop(h,p){
    if(h.waste.length>=LIMITS.waste){p.poopPending=true;return;}
    const rear=p.x-22*p.dir,x=rear<8||rear>352?p.x+22*p.dir:rear;
    h.waste.push({id:h.nextId++,x:clamp(x,8,352),y:p.y+3,kind:'poop',fall:1,age:0,born:h.time,rotten:true,claimed:null});h.pooped++;p.poopPending=false;
  }
  function dispatch(h){
    if(h.trucks.length)return;
    const rotten=groundScraps(h).filter(s=>s.rotten&&(s.kind!=='poop'||h.time-s.born>=.22)).sort((a,b)=>a.x-b.x);
    if(!rotten.length)return;
    const two=groundScraps(h).length>=6&&rotten.length>=2;
    const groups=two?[rotten.slice(0,Math.ceil(rotten.length/2)),rotten.slice(Math.ceil(rotten.length/2))]:[rotten];
    groups.forEach((group,i)=>{
      const dir=two?(i===0?1:-1):(group.reduce((n,s)=>n+s.x,0)/group.length<180?1:-1);
      const start=dir>0?-32:392,end=dir>0?Math.max(...group.map(s=>s.x))+16:Math.min(...group.map(s=>s.x))-16;
      h.trucks.push({id:h.nextId++,dir,x:start,start,end,phase:'sweep',elapsed:0,targets:group.map(s=>s.id),smile:false,countedSmile:false});
    });h.dispatches++;
  }
  function tick(h,dt,{lives=5,lite=false,running=true,visible=true,practice=false}={}){
    if(!visible||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(.1,dt);h.time+=dt;sync(h,lives,lite);const starts=h.pets.map(p=>p.x);
    const dragging=id=>h.drag&&h.drag.pet===id;
    for(const s of h.scraps){
      if(s.fall<1){s.fall=Math.min(1,s.fall+dt/s.fallLife);const p=s.fall;s.x=s.startX+(s.endX-s.startX)*p;s.y=s.startY+(s.endY-s.startY)*p*p;}
      else{s.age+=dt;s.rotten=s.age>=LIMITS.rot;if(s.rotten)s.claimed=null;}
    }
    for(const s of h.waste)s.age+=dt;
    h.pickups=h.pickups.filter(p=>h.time-p.born<.2);
    for(const p of h.pets){
      if(running)p.hunger+=dt;
      if(practice){p.sleepUntil=0;p.nextActivity=Infinity;}
      if(p.poopPending)dropPoop(h,p);
      if(dragging(p.id)||p.practiceTargeted)continue;
      if(p.fall){fallStep(p,dt,h.time);continue;}
      if(p.lofted){if(h.time<p.frontUntil)continue;p.lofted=false;}
      p.y=632;
      if(p.sleepUntil>h.time){p.hop=null;p.airY=0;p.hopFrame=0;p.moving=false;continue;}
      if(p.hop){advanceHop(p,dt,h.time);continue;}
      if(p.sleepUntil){p.hop=null;p.airY=0;p.hopFrame=0;p.sleepUntil=0;p.nextActivity=h.time+8+hash(p.id+h.time)*15;}
      if(p.chew>0){
        p.chew=Math.max(0,p.chew-dt);p.mealElapsed=LIMITS.meal-p.chew;
        if(!p.swallowed&&p.mealElapsed>=LIMITS.swallow){p.swallowed=true;p.hunger=0;h.eaten++;}
        if(!p.chew){dropPoop(h,p);p.meal=null;p.playUntil=h.time+.6;p.restUntil=h.time+1.2;}
        continue;
      }
      if(p.restUntil>h.time)continue;
      let food=h.scraps.find(s=>s.id===p.target&&!s.rotten&&s.fall>=1&&s.claimed===p.id);
      if(!food){p.target=null;const foods=groundScraps(h).filter(s=>!s.rotten&&(s.claimed===null||s.claimed===p.id));foods.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));food=foods[0];if(food){p.target=food.id;food.claimed=p.id;}}
      if(food){const dx=food.x-p.x;p.dir=dx<0?-1:1;if(Math.abs(dx)>=5)startHop(p,p.x+Math.sign(dx)*Math.min(Math.abs(dx),32),Math.abs(dx)>80);if(Math.abs(food.x-p.x)<5){p.chew=LIMITS.meal;p.mealElapsed=0;p.swallowed=false;p.meal={id:food.id,kind:food.kind};p.target=null;p.y=632;h.scraps=h.scraps.filter(s=>s!==food);}}
      else if(!isCrying(p)&&!(p.hunger>=LIMITS.hungry&&(h.time+p.id)%6<2.5)){if(h.time>=(p.nextActivity||0)){p.activityCount=(p.activityCount||0)+1;p.nextActivity=h.time+10+hash(p.id+p.activityCount*31)*15;if(hash(p.id*17+p.activityCount*13)<.5){p.sleepUntil=h.time+20;p.moving=false;continue;}p.jumpUntil=h.time+1.2;}const dx=Math.sin(h.time*.65+p.id*2.7);startHop(p,p.x+Math.sign(dx)*14,p.jumpUntil>h.time);if(Math.abs(dx)>.15)p.dir=dx>0?1:-1;}
    }
    separate(h);for(const p of h.pets)recordWalk(p,Math.abs(p.x-starts[p.id]),!isCrying(p)&&!p.chew&&!dragging(p.id)&&!(p.sleepUntil>h.time));
    dispatch(h);
    for(const t of h.trucks){
      t.elapsed+=dt;
      if(t.phase==='sweep'){
        const previous=t.x;t.x=t.start+(t.end-t.start)*Math.min(1,t.elapsed/1.05);
        const collect=s=>{
          const collected=s.rotten&&s.fall>=1&&t.targets.includes(s.id)&&s.x>=Math.min(previous,t.x)-19&&s.x<=Math.max(previous,t.x)+19;
          if(collected){h.cleanCount++;if(s.kind==='poop')h.poopCleaned++;h.pickups.push({x:s.x,y:s.y,kind:s.kind,born:h.time,truck:t.id});h.pickups=h.pickups.slice(-LIMITS.pickups);}return !collected;
        };
        h.scraps=h.scraps.filter(collect);h.waste=h.waste.filter(collect);
        if(!groundScraps(h).some(s=>t.targets.includes(s.id))||t.elapsed>=1.05){t.phase='load';t.elapsed=0;}
      }
      if(t.phase==='load'&&!h.pickups.some(p=>p.truck===t.id)){t.phase='celebrate';t.elapsed=0;}
      if(t.phase==='celebrate'){
        t.smile=groundScraps(h).length===0&&h.pickups.length===0;
        if(t.smile&&!t.countedSmile){t.countedSmile=true;h.smiles++;}
        if(t.elapsed>=.32){t.phase='exit';t.elapsed=0;t.exitStart=t.x;}
      }else if(t.phase==='exit'){t.x=t.exitStart+((t.dir>0?394:-34)-t.exitStart)*Math.min(1,t.elapsed/.25);}
    }
    h.trucks=h.trucks.filter(t=>t.phase!=='exit'||t.elapsed<.25);
  }
  function grab(h,id,pointerId){
    const p=h.pets.find(p=>p.id===id);if(!p||h.drag)return false;
    if(p.target){const food=h.scraps.find(s=>s.id===p.target);if(food)food.claimed=null;}
    p.lofted=true;p.dragTilt=0;p.fall=null;p.hop=null;p.airY=0;p.hopFrame=0;p.hopPose=0;p.sleepUntil=0;p.nextActivity=h.time+12;p.target=null;if(!p.meal)p.chew=0;h.drag={pet:id,pointerId,neighbors:h.pets.filter(o=>o.side===p.side&&o!==p).map(o=>({id:o.id,left:p.x<o.x}))};return true;
  }
  function drag(h,x,y){const p=h.drag&&h.pets.find(p=>p.id===h.drag.pet);if(p){p.dragTilt=clamp((x-p.x)*.006,-.12,.12);p.x=laneX(x);p.y=clamp(y,40,632);}}
  function release(h){if(!h.drag)return;const p=h.pets.find(p=>p.id===h.drag.pet);if(p){p.playUntil=h.time+10;p.lofted=true;p.fall={vy:0,bounces:0};}h.drag=null;}
  function mood(h,p){return h.drag&&h.drag.pet===p.id?'held':p.fall||p.lofted?'happy':p.sleepUntil>h.time?'sleeping':p.hop?'hopping':p.chew>0?'eating':p.playUntil>h.time?'happy':p.target!==null?'seeking':p.hunger>=LIMITS.crying?'crying':p.hunger>=LIMITS.hungry?'hungry':'idle';}
  function performancePose(h,p,pose){
    if(['sleeping','crying','eating'].includes(pose))return {tilt:0,stretch:1,blink:0};
    const id=p.id||0,cycle=3.1+id*.47,phase=(h.time+hash(id+19)*cycle)%cycle,react=p.reactAt===undefined?Infinity:h.time-p.reactAt;
    let blink=phase<.18?Math.sin(phase/.18*Math.PI)**2:0,tilt=0,stretch=1;
    if(p.hop){const j=p.hop,u=clamp((j.t-(j.prepare??.14))/j.flight,0,1);tilt=p.airY>0?Math.sin(u*Math.PI)*.035:0;blink=0;}
    else if(p.fall){tilt=p.fall.settle?0:Math.sin(h.time*5+id)*.045;blink=0;}
    else if(pose==='held'){tilt=p.dragTilt||0;stretch=1.02;}
    else {tilt=Math.sin(h.time*(1.3+id*.13)+id*2.7)*.018;stretch=1+Math.sin(h.time*(2+id*.15)+id)*.009;}
    if(react>=0&&react<.45){tilt+=Math.sin(react*28)*.07*(1-react/.45);if(react<.18)blink=Math.max(blink,Math.sin(react/.18*Math.PI)**2);}
    return {tilt,stretch,blink};
  }

  const sprites=new Map();
  let artStatus='pending',truckArt=null,truckArtStatus='pending',cycleStatus='pending',feedStatus='pending';
  function mealFrame(elapsed){return elapsed<2.4?{kind:'chew',frame:Math.floor(elapsed*10)%12}:{kind:'digest',frame:clamp(Math.floor((elapsed-2.4)*10+1e-8),0,11)};}
  function creatureFrame(pose,time,id=0){const n=Math.floor(time*5+id);return pose==='eating'?4+n%4:pose==='hungry'?8+n%2:pose==='crying'?10+n%2:pose==='held'?12+n%2:pose==='happy'?14+n%2:n%4;}
  function loadTruckArt(){
    if(truckArtStatus!=='pending')return;truckArtStatus='loading';const image=new Image();
    image.onload=()=>{if(image.naturalWidth===1254&&image.naturalHeight===1254){truckArt=image;truckArtStatus='ready';}else truckArtStatus='fallback';};image.onerror=()=>{truckArtStatus='fallback'};image.src='./cleanup-trucks.webp';
  }
  function sleepBlend(time){const phase=time*2.5,frame=Math.floor(phase)%8,t=phase-Math.floor(phase);return {frame,next:(frame+1)%8,mix:t*t*(3-2*t)};}
  function loopFrame(kind,time){return Math.floor(time*(kind==='sleep'?2.5:kind==='fountain'?12:16))%(kind==='sleep'?8:12);}
  // Hold readable poses, then blend directly to the next one in 55ms.
  // Explicit frame pairs avoid scrubbing through unrelated poses on a reverse munch.
  const EATING_KEYS=[[0,0],[.14,1],[.28,2],[.42,3]];
  const MUNCH=[4,5,6,7,8,7,6,5];
  for(let i=0;i<21;i++)EATING_KEYS.push([.56+i*.11,MUNCH[i%MUNCH.length]]);
  EATING_KEYS.push([2.88,9],[3.04,10],[3.2,11]);
  function eatingPose(time){
    let i=0;while(i+1<EATING_KEYS.length&&time>=EATING_KEYS[i+1][0])i++;
    const [at,frame]=EATING_KEYS[i],previous=EATING_KEYS[Math.max(0,i-1)][1];
    const u=clamp((time-at)/.055,0,1),mix=u*u*(3-2*u);
    return mix<1?{frame:previous,next:frame,mix}:{frame,next:frame,mix:0};
  }
  function drawBlob(c,h,p,pose){
    const airborne=!['sleeping','crying','eating','held'].includes(pose),acting=performancePose(h,p,pose);
    c.save();c.translate(0,-(airborne?(p.airY||0):0)+5);c.rotate(acting.tilt);c.scale(1/acting.stretch,acting.stretch);c.translate(0,-5);
    const kind=pose==='sleeping'?'sleep':pose==='crying'?'fountain-cry':pose==='eating'?'eating':'bounce';
    const time=h.time+(p.id||0)*.37;
    const frame=kind==='sleep'?time*2.5%8:kind==='fountain-cry'?time*12%12:kind==='eating'?eatingPose(p.mealElapsed||0):airborne&&(p.hop||p.fall)?(p.hopPose??p.hopFrame):0;
    if(typeof PaopaoArt==='undefined'||!PaopaoArt.draw(c,kind,frame)){
      ellipse(c,0,-13,15,18,'#A5A444');ellipse(c,0,-5,11,10,'#fff0cf');
      for(const x of [-6,6]){ellipse(c,x,-21,5,6,'#fff');ellipse(c,x,-21,4,5,'#101620');ellipse(c,x-1,-23,1.5,1.7,'#fff');ellipse(c,x+1,-19,.6,.6,'#fff');}
    }
    if(pose==='sleeping'){c.fillStyle='#bfeeff';c.font='bold 8px system-ui';c.fillText('z Z',-5,-24+Math.sin(h.time)*2);}
    c.restore();
  }
  function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
  function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function cycleFrame(pose,distance,time,id=0){return pose==='crying'?Math.floor(time*10+id*2)%12:Math.floor((distance||0)/LIMITS.walkCycleDistance*12+1e-8)%12;}
  function drawPoop(c,x,y,size=1){c.save();c.translate(x,y);c.scale(size*1.8,size*1.8);ellipse(c,0,1.6,4.3,1.1,'#100c1766');ellipse(c,0,0,4,2,'#80573d');ellipse(c,-.3,-1.6,2.8,1.8,'#a37b50');ellipse(c,.5,-3,1.7,1.3,'#b89161');ellipse(c,-.2,-3.5,.7,.5,'#d0ac78');c.restore();}
  function truckSprite(){
    const key='truck';if(sprites.has(key))return sprites.get(key);
    const a=document.createElement('canvas');a.width=150;a.height=99;const c=a.getContext('2d');c.scale(3,3);
    for(const x of [11,38]){ellipse(c,x,27,5,5,'#071020');ellipse(c,x,27,2.6,2.6,'#7898ab');ellipse(c,x,27,1.2,1.2,'#c9e5ef');}
    const bin=c.createLinearGradient(0,4,0,26);bin.addColorStop(0,'#8cddc6');bin.addColorStop(.3,'#3a9b97');bin.addColorStop(1,'#1c5367');c.fillStyle=bin;rounded(c,3,5,27,21,3);c.fill();c.fillStyle='#a1f0ce';c.fillRect(2,4,29,3);
    c.strokeStyle='#b0fce0';c.lineWidth=1.4;c.beginPath();c.arc(16,15,5,.2,5.2);c.stroke();c.fillStyle='#c2ffe6';c.beginPath();c.moveTo(19,9);c.lineTo(23,11);c.lineTo(19,14);c.fill();
    const cab=c.createLinearGradient(0,8,0,27);cab.addColorStop(0,'#ffe49c');cab.addColorStop(.4,'#ffc05d');cab.addColorStop(1,'#db793d');c.fillStyle=cab;rounded(c,29,10,18,17,3);c.fill();c.fillStyle='#143f59';rounded(c,32,11,12,10,2);c.fill();c.fillStyle='#fff0a6';c.fillRect(45,22,3,3);c.fillStyle='#fb9070';c.fillRect(2,22,2,3);
    c.fillStyle='#a9eff3';c.fillRect(33,12,9,1);c.fillStyle='#c4733f';c.fillRect(31,26,16,1);sprites.set(key,a);return a;
  }
  function illustratedTruckSprite(frame){
    const key='truck-art'+frame;if(sprites.has(key))return sprites.get(key);
    const a=document.createElement('canvas');a.width=156;a.height=122;
    a.getContext('2d').drawImage(truckArt,frame%2*627+12,Math.floor(frame/2)*627+74,603,473,0,0,156,122);sprites.set(key,a);return a;
  }
  function render(c,h,{lite=false,scale=1,paintGround}={}){
    while(sprites.size>128)sprites.delete(sprites.keys().next().value);
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,360,640);if(paintGround)paintGround(c);
    for(const s of h.scraps){
      c.save();c.translate(s.x,s.y);c.scale(1.8,1.8);c.rotate(s.fall<1?Math.sin(s.fall*7+s.id)*.5:0);
      ellipse(c,0,2,4.5,1.2,'#05091e6b');ellipse(c,0,0,4.2,2.8,s.rotten?'#665748':'#b65c46');ellipse(c,-1,-.8,2.4,1.3,s.rotten?'#8b8e52':'#f5b48a');
      if(s.rotten){ellipse(c,2,0,1,.8,'#493451');if(!lite){c.strokeStyle='#98a86477';c.lineWidth=.7;c.beginPath();c.moveTo(-1,-4);c.quadraticCurveTo(2,-6,-1+Math.sin(h.time*2+s.id)*2,-9);c.stroke();}}c.restore();
    }
    for(const s of h.waste){const age=h.time-s.born;drawPoop(c,s.x,s.y-(age<.24?Math.sin(age/.24*Math.PI)*2:0));}
    for(const p of h.pickups){const t=h.trucks.find(t=>t.id===p.truck);if(!t)continue;const a=clamp((h.time-p.born)/.2,0,1),x=p.x+(t.x-t.dir*12-p.x)*a,y=p.y+(599-p.y)*a-Math.sin(a*Math.PI)*9;c.save();c.globalAlpha=1-a*.5;if(p.kind==='poop')drawPoop(c,x,y,1-a*.6);else ellipse(c,x,y,3*(1-a*.6),2*(1-a*.6),'#a98b5a');c.restore();}
    for(const t of h.trucks){
      if(t.phase==='sweep'){c.save();c.translate(t.x-t.dir*18,624);c.strokeStyle='#7bd7d0';c.lineWidth=1;for(let i=0;i<3;i++){const angle=h.time*24+i*Math.PI*2/3;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(angle)*5,Math.sin(angle)*2);c.stroke();}c.restore();}
      c.save();c.translate(t.x,621);c.scale(t.dir,1);
      if(truckArt)c.drawImage(illustratedTruckSprite((t.smile?2:0)+(t.phase==='load'?1:Math.floor(h.time*7)%2)),-26,-35,52,40.7);
      else{
      c.drawImage(truckSprite(),-25,-27,50,33);
      for(const x of [10,16]){ellipse(c,x,-11.7,1.6,2,'#c9fbff');ellipse(c,x+.4,-11.5,.7,1.1,'#153345');}
      if(t.smile){c.fillStyle='#ffffff';c.beginPath();c.moveTo(9,-7.8);c.quadraticCurveTo(13,-1.2,18,-7.8);c.closePath();c.fill();c.strokeStyle='#8d432f';c.lineWidth=.6;c.stroke();}
      else{c.strokeStyle='#f9d894';c.lineWidth=1;c.beginPath();c.moveTo(11,-6);c.lineTo(16,-6);c.stroke();}
      }c.restore();
      if(t.smile){c.save();c.fillStyle='#b9fff2';c.textAlign='center';c.font='800 7px system-ui';c.fillText('All clean!',clamp(t.x,25,335),577);c.restore();}
    }
    for(const p of h.pets){
      if(p.practiceVisit)continue;
      const pose=mood(h,p),frame=Math.floor(h.time*(pose==='eating'?10:6)+p.id)%4;
      c.save();c.translate(p.x,p.y);// Front-facing art keeps food in Paopao's right hand regardless of travel direction.
      // The bottom anchor stays fixed; hop physics alone supplies travel and elevation.
      drawBlob(c,h,p,pose);
      if(pose==='held'||pose==='happy'){c.fillStyle='#ffb5d0';c.font='bold 9px system-ui';c.fillText('♥',-6,-28+Math.sin(h.time*5));}
      c.restore();
      if(p.practiceIrritation){
        const pulse=1+Math.sin(h.time*(5+p.practiceIrritation*5))*.09;
        c.save();c.translate(clamp(p.x+16,14,346),p.y-(p.airY||0)-47);c.scale(pulse,pulse);c.rotate(Math.sin(h.time*4)*.08);
        c.font=(18+p.practiceIrritation*5)+'px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff5146';c.shadowBlur=4;c.fillText('💢',0,0);c.restore();
      }
      if(p.sayUntil>h.time){c.save();c.fillStyle='#071b2df5';rounded(c,clamp(p.x-24,2,310),p.y-43,48,15,5);c.fill();c.fillStyle='#e6faff';c.font='700 9px system-ui';c.textAlign='center';c.fillText('pao pao',clamp(p.x,26,334),p.y-32);c.restore();}
      if(!(p.sayUntil>h.time)&&(pose==='hungry'||pose==='crying')&&(h.time+p.id*1.2)%7<2.5){c.save();c.fillStyle='#071b2de8';rounded(c,clamp(p.x-21,2,316),p.y-43,42,14,4);c.fill();c.fillStyle='#e6faff';c.font='700 7px system-ui';c.textAlign='center';c.fillText('Feed me!',clamp(p.x,23,337),p.y-33);c.restore();}
    }

  }
  function attach({game,state,ground,fps=()=>30,paintLauncher,paintBase}){
    const canvas=document.getElementById('habitatCanvas'),handles=document.getElementById('habitatHandles');
    const airCanvas=document.createElement('canvas');airCanvas.id='paopaoAirCanvas';airCanvas.setAttribute('aria-hidden','true');game.append(airCanvas);
    let h=makeState(),last=0,lastDraw=0,scale=0,capture=null,c=null;try{c=canvas.getContext('2d')}catch{}
    const air=airCanvas.getContext('2d');
    if(!c){canvas.hidden=true;return {get model(){return h;},reset(){h=makeState()},sync(){},emit(){return 0},cancel(){}};}
    const play=()=>!!state.paused&&!state.practiceMode;
    const point=e=>{const r=game.getBoundingClientRect();return {x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*640/r.height};};
    const finish=()=>{release(h);if(capture){const {el,id}=capture;capture=null;if(el.hasPointerCapture(id))el.releasePointerCapture(id);}};
    for(let id=0;id<LIMITS.pets;id++){
      const b=document.createElement('button');b.type='button';b.className='scavenger-handle';b.dataset.scavenger=id;b.setAttribute('aria-label','Play with Paopao '+(id+1)+'. Drag, or use arrow keys.');b.hidden=true;
      b.addEventListener('pointerdown',e=>{if(state.practiceMode||!(play()||h.pets[id]?.lofted)||!grab(h,id,e.pointerId))return;const wasAir=!!h.pets[id].fall||h.pets[id].y<632;e.preventDefault();e.stopPropagation();b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);capture={el:b,id:e.pointerId,start:point(e),moved:false,wasAir};});
      b.addEventListener('lostpointercapture',()=>{if(h.drag&&h.drag.pet===id)finish();});
      b.addEventListener('keydown',e=>{const p=h.pets.find(p=>p.id===id);if(state.practiceMode||!p||!(play()||p.lofted))return;const moves={ArrowLeft:[-7,0],ArrowRight:[7,0],ArrowUp:[0,-5],ArrowDown:[0,5]};if(moves[e.key]){e.preventDefault();if(p.lofted){p.x=laneX(p.x+moves[e.key][0]);p.y=clamp(p.y+moves[e.key][1],40,632);if(p.fall)p.fall.vy=0;p.playUntil=h.time+10;return;}const from=h.pets.map(p=>p.x);p.sleepUntil=0;p.nextActivity=h.time+12;if(moves[e.key][0])p.dir=Math.sign(moves[e.key][0]);startHop(p,p.x+moves[e.key][0]);p.y=632;p.playUntil=h.time+1;separate(h);for(const actor of h.pets)recordWalk(actor,Math.abs(actor.x-from[actor.id]));}else if(e.key===' '||e.key==='Enter'){e.preventDefault();p.playUntil=h.time+1;p.reactAt=h.time;p.restUntil=Math.max(p.restUntil||0,h.time+.45);}});
      handles.append(b);
    }
    game.addEventListener('pointermove',e=>{h.pointer=point(e);if(h.drag&&h.drag.pointerId===e.pointerId){if(capture&&Math.hypot(h.pointer.x-capture.start.x,h.pointer.y-capture.start.y)>5)capture.moved=true;drag(h,h.pointer.x,h.pointer.y);e.preventDefault();e.stopPropagation();}},{capture:true,passive:false});
    for(const type of ['pointerup','pointercancel'])game.addEventListener(type,e=>{if(h.drag&&h.drag.pointerId===e.pointerId){const p=h.pets.find(p=>p.id===h.drag.pet),tap=type==='pointerup'&&capture&&!capture.moved,groundTap=tap&&!capture.wasAir;if(tap&&p)p.sayUntil=h.time+1.6;finish();if(groundTap&&p){p.reactAt=h.time;p.restUntil=Math.max(p.restUntil||0,h.time+.45);p.dragTilt=0;p.fall=null;p.lofted=false;p.y=632;p.hopFrame=0;p.hopPose=0;}e.stopPropagation();}if(e.pointerType==='touch')h.pointer=null;},true);
    game.addEventListener('pointerleave',()=>{if(!h.drag)h.pointer=null;});
    const suspend=()=>{last=0;h.pointer=null;finish();};window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',suspend);
    const updateHandles=()=>{
      const enabled=play();game.classList.toggle('habitat-play',enabled);if(capture&&!h.drag)finish();
      for(const b of handles.children){const p=h.pets[Number(b.dataset.scavenger)];b.hidden=!p||state.practiceMode||(!enabled&&!p.lofted);if(p){b.style.left=(p.x-17)+'px';b.style.top=(p.y-27)+'px';}}
    };
    function frame(now){
      const dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;
      if(!document.hidden){
        if(!state.practiceRage)tick(h,dt,{lives:state.lives,lite:state.liteMode,running:state.running,practice:!!state.practiceMode});updateHandles();
        if(c&&now-lastDraw>=1000/fps()-1){lastDraw=now;const wanted=state.liteMode?1:Math.min(3,Math.max(1,window.devicePixelRatio||1));if(wanted!==scale){scale=wanted;canvas.width=360*scale;canvas.height=640*scale;airCanvas.width=360*scale;airCanvas.height=640*scale;}render(c,{...h,pets:h.pets.filter(p=>!p.lofted)},{lite:state.liteMode,scale,paintGround:play()?paintBase:undefined});if(play()&&paintLauncher)paintLauncher(c,now);if(air)render(air,{...h,pets:h.pets.filter(p=>p.lofted),scraps:[],waste:[],pickups:[],trucks:[]},{lite:state.liteMode,scale});}
      }
      requestAnimationFrame(frame);
    }
    if(typeof PaopaoArt!=='undefined'){artStatus='loading';PaopaoArt.load().then(()=>{artStatus=cycleStatus=feedStatus='ready';}).catch(()=>{artStatus='fallback';});}loadTruckArt();sync(h,state.lives,state.liteMode);requestAnimationFrame(frame);
    return {get model(){return h;},reset(){finish();h=makeState();last=0;sync(h,state.lives,state.liteMode);updateHandles();},emit(obj){return emit(h,obj,state.liteMode);},sync(){sync(h,state.lives,state.liteMode);updateHandles();},cancel:finish};
  }
  return {LIMITS,makeState,sync,emit,tick,grab,drag,release,mood,render,attach,creatureFrame,cycleFrame,mealFrame,loopFrame,sleepBlend,eatingPose,hopProfile,performancePose,get artStatus(){return artStatus;},get truckArtStatus(){return truckArtStatus;},get cycleStatus(){return cycleStatus;},get feedStatus(){return feedStatus;}};
})();
