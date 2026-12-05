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
  function startHop(p,destination,distant=false){if(p.hop)return;p.hop={start:p.x,end:laneX(destination),t:0,flight:distant?.3:.42,height:distant?13:9};p.hopFrame=0;p.airY=0;}
  function advanceHop(p,dt){const j=p.hop;j.t+=dt;const u=clamp((j.t-.14)/j.flight,0,1);p.x=j.start+(j.end-j.start)*u;p.airY=4*j.height*u*(1-u);p.hopFrame=j.t<.14?Math.min(3,Math.floor(j.t/.14*4)):j.t<.14+j.flight?4+Math.min(5,Math.floor(u*6)):10+Math.min(7,Math.floor((j.t-.14-j.flight)/.24*8));if(j.t>=.38+j.flight){p.hop=null;p.airY=0;p.hopFrame=0;}}
  function fallStep(p,dt,time){
    const f=p.fall;f.vy+=1500*dt;p.y=Math.min(632,p.y+f.vy*dt);p.hopFrame=f.vy<0?5:8;
    if(p.y>=632){f.bounces++;p.hopFrame=15;if(f.bounces<=3)f.vy=-Math.min(900,Math.max(120,Math.abs(f.vy)*.5));else{p.fall=null;p.frontUntil=time+.7;p.playUntil=time+1.2;p.restUntil=time+1.2;}}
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
      if(p.hop){advanceHop(p,dt);continue;}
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
    p.lofted=true;p.fall=null;p.hop=null;p.airY=0;p.hopFrame=0;p.sleepUntil=0;p.nextActivity=h.time+12;p.target=null;if(!p.meal)p.chew=0;h.drag={pet:id,pointerId,neighbors:h.pets.filter(o=>o.side===p.side&&o!==p).map(o=>({id:o.id,left:p.x<o.x}))};return true;
  }
  function drag(h,x,y){const p=h.drag&&h.pets.find(p=>p.id===h.drag.pet);if(p){p.x=laneX(x);p.y=clamp(y,40,632);}}
  function release(h){if(!h.drag)return;const p=h.pets.find(p=>p.id===h.drag.pet);if(p){p.playUntil=h.time+10;p.lofted=true;p.fall={vy:0,bounces:0};}h.drag=null;}
  function mood(h,p){return h.drag&&h.drag.pet===p.id?'held':p.fall||p.lofted?'happy':p.sleepUntil>h.time?'sleeping':p.hop?'hopping':p.chew>0?'eating':p.playUntil>h.time?'happy':p.target!==null?'seeking':p.hunger>=LIMITS.crying?'crying':p.hunger>=LIMITS.hungry?'hungry':'idle';}

  const palettes=[['#bef7c7','#5abca4','#277485'],['#ffd1e4','#e48bb1','#8d4f93'],['#ffe6a4','#d7af5a','#9c6b49'],['#cfceff','#9298e2','#525b9c']];
  const sprites=new Map();
  let creatureArt=null,artStatus='pending',truckArt=null,truckArtStatus='pending',walkArt=null,cryArt=null,cycleStatus='pending',chewArt=null,digestArt=null,feedStatus='pending';
  const CHEW_BOXES=[[32,46,353,325],[27,46,349,325],[22,47,343,325],[17,47,338,325],[33,43,353,322],[28,42,349,322],[24,43,342,322],[17,43,339,322],[32,42,353,321],[27,42,349,321],[22,42,343,321],[18,43,339,321]];
  const DIGEST_BOXES=[[23,42,346,317],[24,42,346,317],[25,42,346,317],[25,42,345,317],[23,43,346,317],[23,43,346,317],[24,43,346,317],[21,53,344,317],[22,61,348,317],[18,56,351,316],[23,44,346,316],[25,43,345,316]];
  function loadMealArt(){
    if(feedStatus!=='pending')return;feedStatus='loading';let ready=0;
    for(const [kind,file] of [['chew','scavenger-chew.webp'],['digest','scavenger-digest.webp']]){const image=new Image();image.onload=()=>{if(image.naturalWidth!==1448||image.naturalHeight!==1086){feedStatus='fallback';return;}if(kind==='chew')chewArt=image;else digestArt=image;if(++ready===2)feedStatus='ready';};image.onerror=()=>{feedStatus='fallback'};image.src='./'+file;}
  }
  function mealFrame(elapsed){return elapsed<2.4?{kind:'chew',frame:Math.floor(elapsed*10)%12}:{kind:'digest',frame:clamp(Math.floor((elapsed-2.4)*10+1e-8),0,11)};}
  const WALK_BOXES=[[40,58,335,313],[42,58,334,312],[39,59,334,312],[37,67,337,314],[32,67,331,313],[34,62,334,312],[37,69,336,314],[39,70,339,314],[34,63,339,313],[39,59,336,306],[43,59,335,312],[41,60,336,313]];
  function loadCycleArt(){
    if(cycleStatus!=='pending')return;cycleStatus='loading';let ready=0;
    for(const [kind,file] of [['walk','scavenger-walk.webp'],['cry','scavenger-cry.webp']]){const image=new Image();image.onload=()=>{if(image.naturalWidth!==1448||image.naturalHeight!==1086){cycleStatus='fallback';return;}if(kind==='walk')walkArt=image;else cryArt=image;if(++ready===2)cycleStatus='ready';};image.onerror=()=>{cycleStatus='fallback'};image.src='./'+file;}
  }
  // Original 4x4 generated atlas. Per-cell trims anchor the feet despite pose changes.
  const CREATURE_BOXES=[[22,48,296,280],[20,50,301,280],[25,60,295,278],[23,50,298,279],[23,47,297,279],[28,39,304,279],[24,42,298,278],[27,51,295,279],[22,38,301,279],[22,23,307,277],[28,53,287,279],[29,62,285,279],[28,35,303,274],[24,20,299,253],[25,52,296,282],[21,53,302,283]];
  const CREATURE_EYES=[[[133,96],[250,103]],[[134,97],[251,105]],[[138,114],[247,119]],[[140,97],[256,105]],[[133,97],[250,101]],[[135,88],[253,95]],[[137,91],[250,97]],[[145,98],[258,104]],[[134,86],[250,93]],[[138,70],[253,84]],[[137,121],[250,124]],[[145,135],[256,142]],[[135,76],[250,82]],[[137,60],[251,72]],[[138,87],[252,92]],[[146,90],[258,99]]];
  function creatureFrame(pose,time,id=0){const n=Math.floor(time*5+id);return pose==='eating'?4+n%4:pose==='hungry'?8+n%2:pose==='crying'?10+n%2:pose==='held'?12+n%2:pose==='happy'?14+n%2:n%4;}
  function loadCreatureArt(){
    if(artStatus!=='pending')return;artStatus='loading';const image=new Image();
    image.onload=()=>{if(image.naturalWidth===1269&&image.naturalHeight===1240){creatureArt=image;artStatus='ready';}else artStatus='fallback';};image.onerror=()=>{artStatus='fallback'};image.src='./scavenger-creatures.webp';
  }
  function loadTruckArt(){
    if(truckArtStatus!=='pending')return;truckArtStatus='loading';const image=new Image();
    image.onload=()=>{if(image.naturalWidth===1254&&image.naturalHeight===1254){truckArt=image;truckArtStatus='ready';}else truckArtStatus='fallback';};image.onerror=()=>{truckArtStatus='fallback'};image.src='./cleanup-trucks.webp';
  }
  const LOOP_DEFS={"fountain": {"file": "blob-fountain.webp", "cols": 4, "rows": 3, "box": [2, 108, 357, 327]}, "sleep": {"file": "blob-sleep-prone.webp", "cols": 4, "rows": 2, "box": [31, 143, 416, 330]}, "bounce": {"file": "blob-bounce.webp", "cols": 6, "rows": 3, "box": [21, 17, 277, 279]}};
  const loopArt={};
  function loadLoopArt(){for(const [kind,def] of Object.entries(LOOP_DEFS)){const image=new Image();image.onload=()=>loopArt[kind]=image;image.src='./'+def.file;}}
  let sleepBlendCanvas=null,sleepBlendTime=-1;
  function sleepBlend(time){const phase=time*2.5,frame=Math.floor(phase)%8,t=phase-Math.floor(phase);return {frame,next:(frame+1)%8,mix:t*t*(3-2*t)};}
  function drawSleeping(c,time){
    const image=loopArt.sleep;if(!image)return false;const d=LOOP_DEFS.sleep,b=d.box,w=40,h=w*(b[3]-b[1])/(b[2]-b[0]);
    if(!sleepBlendCanvas){sleepBlendCanvas=document.createElement('canvas');sleepBlendCanvas.width=144;sleepBlendCanvas.height=Math.round(144*h/w);}
    if(sleepBlendTime!==time){sleepBlendTime=time;const cc=sleepBlendCanvas.getContext('2d'),pose=sleepBlend(time);cc.clearRect(0,0,sleepBlendCanvas.width,sleepBlendCanvas.height);cc.globalCompositeOperation='source-over';
      for(const [frame,alpha] of [[pose.frame,1-pose.mix],[pose.next,pose.mix]]){cc.globalAlpha=alpha;cc.drawImage(image,Math.round(frame%d.cols*image.width/d.cols)+b[0],Math.round(Math.floor(frame/d.cols)*image.height/d.rows)+b[1],b[2]-b[0],b[3]-b[1],0,0,sleepBlendCanvas.width,sleepBlendCanvas.height);cc.globalCompositeOperation='lighter';}cc.globalAlpha=1;cc.globalCompositeOperation='source-over';}
    c.drawImage(sleepBlendCanvas,-w/2,5-h,w,h);return true;
  }
  function loopFrame(kind,time){const count=kind==='fountain'?12:kind==='sleep'?8:18;return Math.floor(time*(kind==='sleep'?2.5:kind==='fountain'?10:18))%count;}
  function drawLoop(c,kind,time,poseFrame){if(kind==='sleep')return drawSleeping(c,time);const image=loopArt[kind];if(!image)return false;const def=LOOP_DEFS[kind],frame=poseFrame??loopFrame(kind,time),b=def.box,w=kind==='fountain'?60:40,h=w*(b[3]-b[1])/(b[2]-b[0]);c.drawImage(image,Math.round(frame%def.cols*image.width/def.cols)+b[0],Math.round(Math.floor(frame/def.cols)*image.height/def.rows)+b[1],b[2]-b[0],b[3]-b[1],-w/2,5-h,w,h);return true;}
  let blobArt=null;
  const BLOB_BOXES=[[39,70,288,296],[24,109,293,298],[32,33,273,296],[29,61,275,296],[42,52,290,287],[39,46,288,286],[36,43,285,288],[35,49,282,287],[40,30,291,270],[37,33,289,270],[31,22,288,270],[31,47,288,270],[39,21,292,268],[35,23,291,268],[31,34,285,268],[23,57,283,265]];
  function loadBlobArt(){const image=new Image();artStatus='loading';image.onload=()=>{blobArt=image;artStatus='ready';cycleStatus='ready';feedStatus='ready';};image.onerror=()=>artStatus='fallback';image.src='./scavenger-blobs.webp';}
  function drawBlob(c,h,p,pose){
    const elapsed=p.mealElapsed||0;
    const frame=pose==='sleeping'?14+Math.floor(h.time*1.2)%2:pose==='crying'?13:pose==='hungry'?12:pose==='eating'?(elapsed<.8?4+Math.min(3,Math.floor(elapsed*5)):elapsed<2.4?8+Math.floor(elapsed*5)%2:elapsed<3?10:11):0;
    const box=BLOB_BOXES[frame],width=36,height=width*(box[3]-box[1])/(box[2]-box[0]);
    const airborne=pose!=='sleeping'&&pose!=='crying'&&pose!=='eating'&&pose!=='held';
    const phase=p.moving?(p.walkDistance||0)/24*Math.PI*2:h.time*7;
    const bounce=airborne?(p.airY||0):0;
    c.save();c.translate(0,-bounce);const squash=1;c.scale(1/squash,squash);
    const loopKind=pose==='crying'?'fountain':pose==='sleeping'?'sleep':airborne&&(p.hop||p.fall)?'bounce':null;
    if(loopKind&&drawLoop(c,loopKind,h.time,loopKind==='bounce'?p.hopFrame:undefined)){}
    else if(blobArt){c.drawImage(blobArt,Math.round(frame%4*blobArt.width/4)+box[0],Math.round(Math.floor(frame/4)*blobArt.height/4)+box[1],box[2]-box[0],box[3]-box[1],-18,5-height,width,height);}
    else{ellipse(c,0,-10,17,15,'#a4c568');ellipse(c,-6,-17,3,4,'#182332');ellipse(c,6,-17,3,4,'#182332');}
    if(pose==='sleeping'){c.fillStyle='#bfeeff';c.font='bold 8px system-ui';c.fillText('z Z',-5,-height-3+Math.sin(h.time)*2);}
    if(!loopArt.fountain&&pose==='crying'){for(const dir of [-1,1]){const phase=(h.time*2+p.id*.1)%1;ellipse(c,dir*(9+phase*13),-20+phase*11,1,1.6,'#91eaff');}}
    if(!loopKind){const handY=pose==='eating'?-12:-7;ellipse(c,-12,handY,1.7,2.6,'#9db752');ellipse(c,12,handY,1.7,2.6,'#c1cf78');}
    c.restore();
  }
  function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
  function rounded(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function fallbackPetSprite(id,frame){
    const key='pet'+id+':'+frame;if(sprites.has(key))return sprites.get(key);
    const a=document.createElement('canvas');a.width=96;a.height=90;const c=a.getContext('2d');c.scale(3,3);const [light,body,dark]=palettes[id%4];
    c.strokeStyle=dark;c.lineWidth=1.6;c.lineCap='round';for(let i=0;i<3;i++){const xx=7+i*7,dy=Math.sin(frame*Math.PI/2+i*2)*1.5;c.beginPath();c.moveTo(xx,19);c.lineTo(xx-2,23+dy);c.lineTo(xx+1,24+dy);c.stroke();}
    const g=c.createLinearGradient(0,8,0,22);g.addColorStop(0,light);g.addColorStop(.5,body);g.addColorStop(1,dark);ellipse(c,15,15,12.5,8.7,g);ellipse(c,23,13,7.5,8,g);
    c.globalAlpha=.65;ellipse(c,11,10,5.3,2,light);c.globalAlpha=1;
    c.strokeStyle=dark;c.lineWidth=.8;for(const xx of [7,12,17]){c.beginPath();c.moveTo(xx,14);c.quadraticCurveTo(xx-1,18,xx+1,20);c.stroke();}
    c.strokeStyle=body;c.lineWidth=1.2;for(const xx of [20,27]){c.beginPath();c.moveTo(xx,8);c.quadraticCurveTo(xx-2,3,xx-1,2);c.stroke();ellipse(c,xx-1,2,1.7,1.5,light);}
    sprites.set(key,a);return a;
  }
  function illustratedPetSprite(id,frame){
    const key='frog'+id+':'+frame;if(sprites.has(key))return sprites.get(key);
    const box=CREATURE_BOXES[frame],cw=creatureArt.naturalWidth/4,ch=creatureArt.naturalHeight/4;
    const a=document.createElement('canvas');a.width=108;a.height=Math.round(108*(box[3]-box[1])/(box[2]-box[0]));const c=a.getContext('2d');
    // Subtle skin variants retain the reference creature's warm green materials.
    c.filter='hue-rotate('+[0,16,-12,38][id%4]+'deg)';
    c.drawImage(creatureArt,Math.round(frame%4*cw)+box[0],Math.round(Math.floor(frame/4)*ch)+box[1],box[2]-box[0],box[3]-box[1],0,0,a.width,a.height);
    sprites.set(key,a);return a;
  }
  function cycleFrame(pose,distance,time,id=0){return pose==='crying'?Math.floor(time*10+id*2)%12:Math.floor((distance||0)/LIMITS.walkCycleDistance*12+1e-8)%12;}
  function cyclePetSprite(kind,id,frame){
    const key=kind+id+':'+frame;if(sprites.has(key))return sprites.get(key);
    const box=kind==='cry'?[8,60,353,322]:WALK_BOXES[frame],a=document.createElement('canvas');a.width=kind==='cry'?129:108;a.height=Math.round(a.width*(box[3]-box[1])/(box[2]-box[0]));
    const c=a.getContext('2d');c.filter='hue-rotate('+[0,16,-12,38][id%4]+'deg)';c.drawImage(kind==='cry'?cryArt:walkArt,frame%4*362+box[0],Math.floor(frame/4)*362+box[1],box[2]-box[0],box[3]-box[1],0,0,a.width,a.height);sprites.set(key,a);return a;
  }
  function drawCyclePet(c,h,p,pose){
    const crying=pose==='crying',frame=cycleFrame(pose,p.walkDistance,h.time,p.id),box=crying?[8,60,353,322]:WALK_BOXES[frame],width=crying?43:36,s=width/(box[2]-box[0]),height=(box[3]-box[1])*s;
    c.drawImage(cyclePetSprite(crying?'cry':'walk',p.id,frame),-width/2,5-height,width,height);
    if(!crying)return;
    const look=h.pointer?{x:clamp((h.pointer.x-p.x)/70,-1,1),y:clamp((h.pointer.y-p.y)/100,-1,1)}:{x:0,y:0};
    c.save();c.translate(-width/2,5-height);c.scale(s,s);
    for(const [x,angle] of [[126,.22],[240,-.22]]){c.save();c.translate(x-box[0]+look.x*7,147-box[1]+look.y*5);c.rotate(angle);const iris=c.createRadialGradient(-5,-8,1,0,0,23);iris.addColorStop(0,'#4d4b37');iris.addColorStop(.4,'#18252b');iris.addColorStop(.8,'#071321');iris.addColorStop(1,'#42616a');ellipse(c,0,0,17,23,iris);ellipse(c,-5,-9,5,4,'#ffffff');ellipse(c,6,9,2,2,'#bdebf0');c.restore();}c.restore();
  }
  function drawMealPet(c,p){
    const {kind,frame}=mealFrame(p.mealElapsed||0),box=(kind==='chew'?CHEW_BOXES:DIGEST_BOXES)[frame],key=kind+p.id+':'+frame;
    if(!sprites.has(key)){const a=document.createElement('canvas');a.width=108;a.height=Math.round(108*(box[3]-box[1])/(box[2]-box[0]));const cc=a.getContext('2d');cc.filter='hue-rotate('+[0,16,-12,38][p.id%4]+'deg)';cc.drawImage(kind==='chew'?chewArt:digestArt,frame%4*362+box[0],Math.floor(frame/4)*362+box[1],box[2]-box[0],box[3]-box[1],0,0,a.width,a.height);sprites.set(key,a);}
    const height=36*(box[3]-box[1])/(box[2]-box[0]);c.drawImage(sprites.get(key),-18,5-height,36,height);
  }
  function drawPoop(c,x,y,size=1){c.save();c.translate(x,y);c.scale(size*1.8,size*1.8);ellipse(c,0,1.6,4.3,1.1,'#100c1766');ellipse(c,0,0,4,2,'#80573d');ellipse(c,-.3,-1.6,2.8,1.8,'#a37b50');ellipse(c,.5,-3,1.7,1.3,'#b89161');ellipse(c,-.2,-3.5,.7,.5,'#d0ac78');c.restore();}
  function drawIllustratedPet(c,h,p,pose){
    const frame=(pose==='idle'||pose==='seeking')&&!p.moving?0:creatureFrame(pose,h.time,p.id),box=CREATURE_BOXES[frame],s=36/(box[2]-box[0]),height=(box[3]-box[1])*s;
    c.drawImage(illustratedPetSprite(p.id,frame),-18,5-height,36,height);
    c.save();c.translate(-18,5-height);c.scale(s,s);
    const look=pose==='crying'&&h.pointer?{x:clamp((h.pointer.x-p.x)*p.dir/70,-1,1),y:clamp((h.pointer.y-p.y)/100,-1,1)}:{x:.15,y:0};
    for(let i=0;i<2;i++){
      const [ex,ey]=CREATURE_EYES[frame][i],rx=i?11:20,ry=i?22:26;
      c.save();c.translate(ex-box[0]+look.x*(i?4:7),ey-box[1]+look.y*6);c.rotate(i?-.36:.35);
      // A shaded iris and pinpoint reflections sit on the atlas's dimensional eyeballs.
      const iris=c.createRadialGradient(-rx*.3,-ry*.35,1,0,0,ry);iris.addColorStop(0,'#4d4b37');iris.addColorStop(.42,'#18252b');iris.addColorStop(.8,'#071321');iris.addColorStop(1,'#42616a');
      ellipse(c,0,0,rx,ry,iris);ellipse(c,-rx*.28,-ry*.4,rx*.27,ry*.19,'#ffffff');ellipse(c,rx*.35,ry*.4,rx*.12,ry*.09,'#bdebf0');c.restore();
    }
    c.restore();
  }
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
      c.save();c.translate(p.x,p.y);c.scale(pose==='crying'?1:p.dir,1);
      // Walking motion comes from the distance-driven atlas; idle breathing keeps feet planted.
      if(!p.moving&&!['crying','eating','held','sleeping'].includes(pose)){c.translate(0,5);c.scale(1,1+Math.sin(h.time*2+p.id)*.009);c.translate(0,-5);}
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
      b.addEventListener('keydown',e=>{const p=h.pets.find(p=>p.id===id);if(state.practiceMode||!p||!(play()||p.lofted))return;const moves={ArrowLeft:[-7,0],ArrowRight:[7,0],ArrowUp:[0,-5],ArrowDown:[0,5]};if(moves[e.key]){e.preventDefault();if(p.lofted){p.x=laneX(p.x+moves[e.key][0]);p.y=clamp(p.y+moves[e.key][1],40,632);if(p.fall)p.fall.vy=0;p.playUntil=h.time+10;return;}const from=h.pets.map(p=>p.x);p.sleepUntil=0;p.nextActivity=h.time+12;if(moves[e.key][0])p.dir=Math.sign(moves[e.key][0]);startHop(p,p.x+moves[e.key][0]);p.y=632;p.playUntil=h.time+1;separate(h);for(const actor of h.pets)recordWalk(actor,Math.abs(actor.x-from[actor.id]));}else if(e.key===' '||e.key==='Enter'){e.preventDefault();p.playUntil=h.time+1;}});
      handles.append(b);
    }
    game.addEventListener('pointermove',e=>{h.pointer=point(e);if(h.drag&&h.drag.pointerId===e.pointerId){if(capture&&Math.hypot(h.pointer.x-capture.start.x,h.pointer.y-capture.start.y)>5)capture.moved=true;drag(h,h.pointer.x,h.pointer.y);e.preventDefault();e.stopPropagation();}},{capture:true,passive:false});
    for(const type of ['pointerup','pointercancel'])game.addEventListener(type,e=>{if(h.drag&&h.drag.pointerId===e.pointerId){const p=h.pets.find(p=>p.id===h.drag.pet),tap=type==='pointerup'&&capture&&!capture.moved,groundTap=tap&&!capture.wasAir;if(tap&&p)p.sayUntil=h.time+1.6;finish();if(groundTap&&p){p.fall=null;p.lofted=false;p.y=632;p.hopFrame=0;}e.stopPropagation();}if(e.pointerType==='touch')h.pointer=null;},true);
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
    loadBlobArt();loadLoopArt();loadTruckArt();sync(h,state.lives,state.liteMode);requestAnimationFrame(frame);
    return {get model(){return h;},reset(){finish();h=makeState();last=0;sync(h,state.lives,state.liteMode);updateHandles();},emit(obj){return emit(h,obj,state.liteMode);},sync(){sync(h,state.lives,state.liteMode);updateHandles();},cancel:finish};
  }
  return {LIMITS,makeState,sync,emit,tick,grab,drag,release,mood,render,attach,creatureFrame,cycleFrame,mealFrame,loopFrame,sleepBlend,get artStatus(){return artStatus;},get truckArtStatus(){return truckArtStatus;},get cycleStatus(){return cycleStatus;},get feedStatus(){return feedStatus;}};
})();
