/* Separate cosmetic practice simulation: never writes combat progress or rewards. */
const MeatPractice=(()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const THROW_DURATION=2.4;
  function throwView(p){const u=clamp(p.t/THROW_DURATION,0,1),e=u*u;return {x:p.x+(p.endX-p.x)*e,y:p.y+(p.endY-p.y)*e,size:14+220*e};}
  function rewardHit(m,feed,obj){m.hits++;m.lastHit=m.time;m.nextAngry=m.time+60;for(const s of m.splats)s.life=Math.min(s.life,s.age+1.5);feed(obj);}
  function splatPlacement(n,angry,lane=1,random=Math.random){
    // Visit every screen region in a shuffled order, then jitter within it.
    const slot=(n*5)%12,x=angry?45+slot%4*90:85+lane*48,y=angry?120+Math.floor(slot/4)*175:190+lane*60;
    return {endX:clamp(x+(random()-.5)*65,25,335),endY:clamp(y+(random()-.5)*85,100,555),size:245+random()*100,rotation:(random()-.5)*.8,flip:random()<.5?-1:1};
  }
  function make(){return {time:0,next:0,serial:0,counterSerial:0,lastHit:0,nextAngry:60,targets:[],rockets:[],trails:[],blasts:[],throws:[],splats:[],windups:[],retaliations:[],hits:0,paopaoHits:0,visitCount:0,visitPending:0,screenVisit:null};}
  function toss(m,p){if(m.targets.length>=5)return;const n=m.serial++,launchY=p.y-30,peak=80+n%3*8;m.targets.push({id:n,x:p.x,y:launchY,vx:(180-p.x)*.35+(n%3-1)*28,vy:-Math.sqrt(520*Math.max(1,launchY-peak)),size:40,frozen:false,shots:0,kind:['steak','chicken','ham'][n%3]});p.sleepUntil=0;p.playUntil=Infinity;p.practiceThrowUntil=m.time+.5;}
  function windup(m,p,kind,jump,lane=1,angry=false){p.sleepUntil=0;jump(p);m.windups.push({pet:p,kind,lane,angry,at:m.time+.22});}
  function fire(m,x,y,pets,settings){
    if(PaopaoVisit.busy(m))return 'cinematic';
    const incoming=[...m.throws].reverse().find(p=>{const v=throwView(p);return !p.dead&&Math.hypot(x-v.x,y-v.y)<=Math.max(20,v.size*.4)});
    if(incoming){if((incoming.shots||0)>=settings.missiles)return 'limit';incoming.frozen=true;incoming.shots=(incoming.shots||0)+1;const v=throwView(incoming);m.rockets.push(rocket(v.x,v.y,settings,{interceptor:incoming}));return 'incoming';}
    // Direct shots and blast splash can both provoke the hidden counterattack.
    const pet=pets.find(p=>Math.hypot(x-p.x,y-(p.y-(p.airY||0)-15))<25);
    if(pet){const inFlight=m.rockets.filter(r=>!r.dead&&r.pet===pet).length;if(inFlight>=settings.missiles)return 'limit';pet.practiceTargeted=true;pet.sleepUntil=0;m.rockets.push(rocket(pet.x,pet.y-(pet.airY||0)-15,settings,{pet}));return 'paopao';}
    const target=[...m.targets].reverse().find(t=>Math.hypot(x-t.x,y-t.y)<t.size*.65);
    if(!target)return 'miss';if(target.shots>=settings.missiles)return 'limit';target.frozen=true;target.shots++;
    m.rockets.push(rocket(target.x,target.y,settings,{target}));return 'target';
  }
  function rocket(x,y,s,extra){const seed=Math.random();return {x:180,y:566,startX:180,startY:566,tx:x,ty:y,arrival:14,curveSeed:seed,age:0,duration:extra.pet?Math.max(.9,Math.hypot(x-180,y-566)/s.speed+.55):0,arcHeight:extra.pet?95+seed*25:0,speed:s.speed,size:s.size,tier:s.tier,trail:s.trail,length:s.length,radius:s.radius,effect:s.effect,timer:0,...extra};}
  function step(m,dt,{pets,settings,feed,impact=()=>{},jump=()=>{}}){
    dt=clamp(dt,0,.05);if(PaopaoVisit.tick(m,dt,pets))return;m.time+=dt;
    const throwers=pets.filter(p=>!p.chew&&!p.fall&&!p.practiceTargeted&&p.y>=631&&!m.windups.some(w=>w.pet===p));
    if(m.time>=m.next&&throwers.length){windup(m,throwers[m.serial%throwers.length],'target',jump);m.next=m.time+1.65;}
    const idle=m.time-m.lastHit,anger=clamp((idle-60)/30,0,1);
    if(idle>=60&&m.time>=m.nextAngry&&throwers.length){windup(m,throwers[m.counterSerial%throwers.length],'counter',jump,1,true);m.nextAngry=m.time+1.1-anger*.75;}
    for(const t of m.targets)if(!t.frozen){t.y+=t.vy*dt+130*dt*dt;t.vy+=260*dt;t.x=clamp(t.x+t.vx*dt,24,336);}
    m.targets=m.targets.filter(t=>t.y<625&&!t.dead);
    for(const r of m.rockets){const dx=r.tx-r.x,dy=r.ty-r.y,d=Math.hypot(dx,dy),move=Math.min(d,r.speed*dt),ox=r.x,oy=r.y;r.angle=Math.atan2(dy,dx);if(r.pet){r.age+=dt;r.flightProgress=Math.min(1,r.age/r.duration);r.x=r.startX+(r.tx-r.startX)*r.flightProgress;r.y=r.startY+(r.ty-r.startY)*r.flightProgress;}else{r.x+=dx/(d||1)*move;r.y+=dy/(d||1)*move;}r.timer+=dt;
      const visual=settings.visual?.(r)||{x:r.x,y:r.y,angle:r.angle};
      if(r.timer>=.032){r.timer=0;const previous=r.trailHead||{x:ox,y:oy};m.trails.push({x:visual.x,y:visual.y,fromX:previous.x,fromY:previous.y,bx:-Math.cos(visual.angle),by:-Math.sin(visual.angle),t:m.time*1000,life:settings.life(r.trail,r.length,settings.lite),style:r.trail.id,seed:m.serial++,tier:r.tier,size:r.trail.particleSize+3,core:true});r.trailHead={x:visual.x,y:visual.y};}
      if(r.pet?r.flightProgress>=1:d<=move+14){r.dead=true;m.blasts.push({x:r.tx,y:r.ty,r:r.radius,style:r.effect.id,t:m.time,life:settings.blastLife(r.effect.id)});
        if(r.pet)r.pet.practiceTargeted=false;
        for(const t of m.targets)if(!t.dead&&(t===r.target||Math.hypot(t.x-r.tx,t.y-r.ty)<=r.radius)){t.dead=true;rewardHit(m,feed,{type:'meat',x:t.x-t.size/2,y:t.y-t.size/2,size:t.size,visualType:t.kind});}
        for(const p of m.throws){const v=throwView(p);if(!p.dead&&(p===r.interceptor||Math.hypot(v.x-r.tx,v.y-r.ty)<=r.radius)){p.dead=true;rewardHit(m,feed,{type:'meat',x:v.x-18,y:v.y-18,size:36,visualType:'meatball'});}}
        const affected=pets.filter(pet=>pet===r.pet||Math.hypot(pet.x-r.tx,pet.y-(pet.airY||0)-15-r.ty)<=r.radius);
        if(affected.length)PaopaoVisit.record(m,r.pet||affected[0]);
        if(PaopaoVisit.busy(m))return;
        for(const pet of affected)if(!(pet.practiceCounterUntil>m.time)){pet.practiceCounterUntil=m.time+4;pet.practiceTargeted=false;impact(pet);m.windups.push({pet,kind:'counter',lane:3,angry:false,at:m.time+.22});m.retaliations.push({pet,next:m.time+.8,left:2});}
      }
    }
    m.rockets=m.rockets.filter(r=>!r.dead);m.targets=m.targets.filter(t=>!t.dead);m.trails=m.trails.filter(p=>m.time*1000-p.t<p.life).slice(-220);m.blasts=m.blasts.filter(b=>m.time-b.t<b.life);
    for(const volley of m.retaliations)if(volley.left&&m.time>=volley.next&&!volley.pet.fall&&volley.pet.y>=631&&!m.windups.some(w=>w.pet===volley.pet)){windup(m,volley.pet,'counter',jump,volley.left);volley.left--;volley.next=m.time+.9;}
    m.retaliations=m.retaliations.filter(v=>v.left);
    for(const w of m.windups)if(m.time>=w.at){w.done=true;const p=w.pet;if(w.kind==='target')toss(m,p);else{const placement=splatPlacement(m.counterSerial++,w.angry,w.lane);m.throws.push({x:p.x,y:p.y-25,t:0,...placement,angry:w.angry});p.practiceThrowUntil=m.time+.4;}}
    m.windups=m.windups.filter(w=>!w.done);
    for(const p of m.throws){if(p.dead)continue;if(!p.frozen)p.t+=dt;if(p.t>=THROW_DURATION){p.dead=true;m.splats.push({x:p.endX,y:p.endY,size:p.size,rotation:p.rotation,flip:p.flip,age:0,life:p.angry?(m.time-m.lastHit>=60?16:1.5):4});}}
    m.throws=m.throws.filter(p=>!p.dead);for(const s of m.splats)s.age+=dt;m.splats=m.splats.filter(s=>s.age<s.life).slice(-18);
  }
  function attach(a){
    let m=null,last=0,lastDraw=0,raf=0,previousPause=false,savedScroll=null,suspended=false;
    window.addEventListener('blur',()=>{suspended=true;last=0;});window.addEventListener('focus',()=>{suspended=false;last=0;});
    const canvas=document.createElement('canvas');canvas.id='practiceCanvas';canvas.width=720;canvas.height=1280;canvas.tabIndex=0;canvas.setAttribute('aria-label','Target practice. Tap tossed meat to launch rockets. Escape returns to Workshop.');canvas.hidden=true;
    const controls=document.createElement('div');controls.className='practice-controls';controls.hidden=true;
    const label=document.createElement('span');label.textContent='Target practice · tap tossed meat';const back=document.createElement('button');back.textContent='Back to Workshop';controls.append(label,back);a.game.append(canvas,controls);
    const visit=PaopaoVisit.attach(a.game);
    const c=canvas.getContext('2d'),atlas=new Image();atlas.src='./paopao-splats.webp';
    const settings=()=>({missiles:a.state.upgrades.missiles,speed:a.speed(),size:a.rocketSize(),tier:a.state.upgrades.rocketSize,trail:a.trail(),length:a.state.upgrades.trailLength,radius:a.radius(),effect:a.effect(),lite:a.state.liteMode,life:a.trailLife,visual:a.visual,blastLife:id=>a.blastLife(id)});
    function close(){if(!m||PaopaoVisit.busy(m))return;cancelAnimationFrame(raf);PaopaoVisit.cancel(m);visit.clear();m=null;a.state.practiceRage=false;controls.style.visibility='';canvas.hidden=true;controls.hidden=true;a.state.practiceMode=false;a.state.paused=previousPause;a.game.classList.remove('practice-mode');a.pets().forEach(p=>{p.practiceTargeted=false;p.practiceCounterUntil=0;p.nextActivity=0;if(p.playUntil===Infinity)p.playUntil=0;});a.back(savedScroll);}
    back.onclick=close;canvas.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
    canvas.addEventListener('pointerdown',e=>{if(!m)return;e.preventDefault();e.stopPropagation();canvas.focus({preventScroll:true});const r=canvas.getBoundingClientRect();fire(m,(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*640/r.height,a.pets(),settings());});
    function sprite(index,x,y,size,alpha=1,rotation=0,flip=1){if(!atlas.complete||!atlas.naturalWidth)return;c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(rotation);c.scale(flip,1);const w=atlas.naturalWidth/2,h=atlas.naturalHeight/2;c.drawImage(atlas,index%2*w,Math.floor(index/2)*h,w,h,-size/2,-size/2,size,size);c.restore();}
    function frame(now){if(!m)return;if(now-lastDraw<1000/(a.fps?.()||30)-1){raf=requestAnimationFrame(frame);return;}lastDraw=now;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!document.hidden&&!suspended&&document.getElementById('overlay').style.display==='none')step(m,dt,{pets:a.pets(),settings:settings(),feed:a.feed,impact:a.impact,jump:a.jump});
      const rage=PaopaoVisit.busy(m);a.state.practiceRage=rage;back.disabled=rage;controls.style.visibility=rage?'hidden':'';label.textContent=rage?'Paopao’s turn — take the punch':'Target practice · tap tossed meat';
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,640);c.fillStyle='#071625ee';c.fillRect(0,0,360,554);c.fillStyle='#c5faff';c.font='bold 12px system-ui';c.textAlign='center';c.fillText('Equipped upgrades · '+m.hits+' targets hit',180,85);c.font='10px system-ui';c.fillText('Rocket '+a.state.upgrades.rocketSize+' · Trail '+a.state.upgrades.trailLength+' · Multi '+a.state.upgrades.missiles+' · Aim '+(a.state.upgrades.crosshair||1),180,101);
      for(const b of m.blasts)a.drawBlast(c,b,(m.time-b.t)/b.life);
      for(const p of m.trails)a.drawTrail(c,p,m.time*1000);
      for(const t of m.targets){c.save();c.translate(t.x,t.y);if(!t.frozen)c.rotate(m.time*2);c.drawImage(a.sprite(t.kind),-20,-20,40,40);c.restore();if(t.frozen)c.drawImage(a.crosshair(),t.x-30,t.y-30,60,60);}
      for(const r of m.rockets){const visual=a.visual(r);c.save();c.translate(visual.x,visual.y);c.rotate(visual.angle);const d=r.size*1.2;c.drawImage(a.sprite('rocket-upgrade-'+r.tier),-d*.58,-d*.5,d,d);c.restore();}
      for(const p of a.pets())if(p.practiceThrowUntil>m.time){c.save();c.strokeStyle='#b6fff1';c.lineWidth=2;c.beginPath();c.arc(p.x+17,p.y-23,5,Math.PI,0);c.stroke();c.restore();}
      for(const p of m.throws){const v=throwView(p);sprite(0,v.x,v.y,v.size);if(p.frozen)c.drawImage(a.crosshair(),v.x-30,v.y-30,60,60);}
      for(const s of m.splats){const index=s.age<.1?1:s.age<.25?2:3;sprite(index,s.x,s.y+Math.min(3,Math.max(0,s.age-.5))*6,s.size*(.78+Math.min(1,s.age/.2)*.22),Math.min(1,(s.life-s.age)/1.3),s.rotation,s.flip);}
      visit.draw(m);
      raf=requestAnimationFrame(frame);
    }
    return {start(){if(m)return;savedScroll=a.scroll();previousPause=a.state.paused;a.state.paused=true;a.state.practiceMode=true;document.getElementById('overlay').style.display='none';a.game.classList.add('practice-mode');canvas.hidden=false;controls.hidden=false;m=make();m.visitArtReady=()=>visit.ready;last=0;suspended=false;canvas.focus({preventScroll:true});raf=requestAnimationFrame(frame);},close,get model(){return m;},get visitReady(){return visit.ready;}};
  }
  return {make,toss,fire,step,attach,splatPlacement,throwView,THROW_DURATION};
})();
