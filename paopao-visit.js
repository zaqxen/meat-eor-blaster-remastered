/* Cosmetic fourth-wall highlight. Its clock freezes the practice simulation. */
const PaopaoVisit=(()=>{
  const ACTOR_END=13.6,DURATION=15.8,ACTION_END=DURATION,PUNCH=7.25;
  const stages=[['glare',0,1.1],['inspect',1.1,3.3],['squish',3.3,5.4],['slide',5.4,6.35],['empty',6.35,6.65],['punch',6.65,7.5],['recoil',7.5,8],['silly',8,12.8],['retreat',12.8,ACTOR_END],['cracks',ACTOR_END,DURATION]];
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function busy(m){return !!m?.screenVisit&&m.screenVisit.elapsed<ACTION_END;}
  function begin(m,pet){
    if(!pet)return;
    m.visitCount=(m.visitCount||0)+1;m.visitPending=Math.max(0,(m.visitPending||0)-1);
    m.screenVisit={pet,elapsed:0,returned:false,id:m.visitCount};
    pet.practiceVisit=true;pet.practiceTargeted=false;pet.sleepUntil=0;pet.lofted=false;pet.fall=null;pet.hop=null;pet.airY=0;
  }
  function record(m,pet){
    m.paopaoHits=(m.paopaoHits||0)+1;
    if(m.irritatedPet)m.irritatedPet.practiceIrritation=0;
    m.irritatedPet=null;
    const cycle=m.paopaoHits%30;
    if(cycle>=24){pet.practiceIrritation=(cycle-23)/6;m.irritatedPet=pet;}
    if(cycle)return;
    m.visitPending=(m.visitPending||0)+1;m.nextVisitPet=pet;
    if(!m.screenVisit&&m.visitArtReady?.()!==false)begin(m,pet);
  }
  function calm(m,pets){
    m.throws=[];m.splats=[];m.retaliations=[];m.windups=[];m.rockets=[];m.trails=[];m.blasts=[];
    m.lastHit=m.time;m.nextAngry=m.time+60;m.next=m.time+.8;
    m.irritatedPet=null;
    for(const p of pets){p.practiceIrritation=0;p.practiceVisit=false;p.practiceTargeted=false;p.practiceCounterUntil=0;p.practiceThrowUntil=0;p.hunger=0;p.sleepUntil=0;p.fall=null;p.hop=null;p.airY=0;p.lofted=false;p.y=632;p.nextActivity=Infinity;p.playUntil=Infinity;}
  }
  function tick(m,dt,pets){
    if(!m.screenVisit&&m.visitPending&&m.visitArtReady?.()!==false)begin(m,m.nextVisitPet||pets[0]);
    const v=m.screenVisit;if(!v)return false;
    v.elapsed+=dt;
    if(v.elapsed>=ACTION_END&&!v.returned){v.returned=true;calm(m,pets);}
    if(v.elapsed>=DURATION){m.screenVisit=null;if(m.visitPending&&m.visitArtReady?.()!==false)begin(m,m.nextVisitPet||pets[0]);}
    return busy(m);
  }
  function cancel(m){if(m?.screenVisit)m.screenVisit.pet.practiceVisit=false;if(m?.irritatedPet)m.irritatedPet.practiceIrritation=0;if(m){m.irritatedPet=null;m.screenVisit=null;m.visitPending=0;}}
  function pose(v){
    const t=v.elapsed,stage=stages.find(s=>t<s[2])||stages[stages.length-1],u=clamp((t-stage[1])/(stage[2]-stage[1]));
    let sequence='face-squish',frame=0,offsetX=0,offsetY=0,alpha=1;
    if(stage[0]==='glare'){frame=u*2;alpha=ease(t/.45);}
    if(stage[0]==='inspect')frame=mix(2,11,u);
    if(stage[0]==='squish')frame=mix(11,15,u);
    if(stage[0]==='slide'){frame=15;offsetX=ease(u)*490;}
    if(stage[0]==='empty'){frame=15;alpha=0;}
    if(stage[0]==='punch'){sequence='incoming-punch';frame=t<PUNCH?mix(0,9,clamp((t-6.65)/(PUNCH-6.65))):mix(9,11,clamp((t-PUNCH)/.25));}
    if(stage[0]==='recoil'){sequence='incoming-punch';frame=mix(11,15,u);alpha=1-ease((u-.7)/.3);}
    if(stage[0]==='silly'||stage[0]==='retreat'){
      sequence='silly-tongue-squint';frame=((t-8)*12)%24;
      if(stage[0]==='silly')alpha=ease(u*12);
      else {offsetX=ease(u)*440;offsetY=-ease(u)*300;alpha=1-ease((u-.6)/.4);}
    }
    if(stage[0]==='cracks')alpha=0;
    return {stage:stage[0],u,sequence,frame,offsetX,offsetY,alpha,visible:t<ACTOR_END,
      crack:clamp((t-PUNCH)/.07)*clamp((DURATION-t)/1.8),shake:t>=PUNCH&&t<PUNCH+.2?(1-(t-PUNCH)/.2)*4:0};
  }
  // Fractional indices interpolate adjacent cells, including the 23 -> 0 loop seam.
  function sample(frame,count,loop=false){
    const f=loop?((frame%count)+count)%count:clamp(frame,0,count-1),a=Math.floor(f);
    return {a,b:loop?(a+1)%count:Math.min(count-1,a+1),weight:f-a};
  }
  function makeCrack(id){
    const a=document.createElement('canvas');a.width=720;a.height=1280;const c=a.getContext('2d');c.scale(2,2);
    let seed=id*871+41;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
    const lines=[],spokes=[],cx=180,cy=320;
    for(let i=0;i<15;i++){
      const angle=i*Math.PI*2/15+(random()-.5)*.2,length=340+random()*130,points=[[cx,cy]];
      for(let j=1;j<=6;j++){const r=length*j/6,offset=(random()-.5)*19;points.push([cx+Math.cos(angle)*r-Math.sin(angle)*offset,cy+Math.sin(angle)*r+Math.cos(angle)*offset]);}
      lines.push(points);spokes.push(points);
      for(let j=1;j<5;j++){const p=points[j],ba=angle+(random()>.5?1:-1)*(.4+random()*.6),d=20+random()*50;lines.push([p,[p[0]+Math.cos(ba)*d*.5,p[1]+Math.sin(ba)*d*.5],[p[0]+Math.cos(ba+.15)*d,p[1]+Math.sin(ba+.15)*d]]);}
    }
    for(let i=0;i<spokes.length;i++)for(let j=1;j<4;j++)if(random()<.65)lines.push([spokes[i][j],spokes[(i+1)%spokes.length][j]]);
    for(const [color,width,offset] of [['#0009',1.8,.6],['#c9e7f5c4',.65,0],['#fff9',.25,-.4]]){c.strokeStyle=color;c.lineWidth=width;c.lineJoin='miter';for(const points of lines){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0]+offset,p[1]+offset):c.moveTo(p[0]+offset,p[1]+offset));c.stroke();}}
    c.fillStyle='#e6faff80';for(let i=0;i<10;i++){const x=cx+(random()-.5)*19,y=cy+(random()-.5)*19;c.beginPath();c.moveTo(x,y);c.lineTo(x+2+random()*3,y-6);c.lineTo(x-2,y-3);c.closePath();c.fill();}return a;
  }
  function attach(game){
    const canvas=document.createElement('canvas');canvas.id='paopaoVisitCanvas';canvas.width=720;canvas.height=1280;canvas.hidden=true;canvas.setAttribute('aria-hidden','true');game.append(canvas);const c=canvas.getContext('2d');
    const blended=document.createElement('canvas');blended.width=720;blended.height=1280;const bc=blended.getContext('2d');
    const sheets={};for(const name of ['face-squish','incoming-punch','silly-tongue-squint']){const image=new Image();image.src='./paopao-visit-'+name+'.webp';sheets[name]=image;}
    let meta={},crack=null,crackId=0;
    fetch('./paopao-visit-art.json').then(r=>r.ok?r.json():{}).then(data=>meta=data.sequences||{}).catch(()=>{});
    canvas.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();});
    const ready=()=>Object.entries(sheets).every(([name,image])=>image.complete&&image.naturalWidth&&meta[name]?.width===image.naturalWidth&&meta[name]?.height===image.naturalHeight);
    function sprite(p){
      const image=sheets[p.sequence],data=meta[p.sequence];if(!image.complete||!image.naturalWidth||!data)return;
      const f=sample(p.frame,data.count,data.loop),first=data.frames[0],scale=Math.max(360/(first[2]-2),640/(first[3]-2));
      // Weighted additive blending gives one premultiplied layer, avoiding dark double edges.
      bc.setTransform(2,0,0,2,0,0);bc.clearRect(0,0,360,640);bc.globalCompositeOperation='lighter';
      for(const [index,weight] of [[f.a,1-f.weight],[f.b,f.weight]]){
        if(!weight)continue;const [x,y,w,h]=data.frames[index],dw=(first[2]-2)*scale,dh=(first[3]-2)*scale;
        bc.globalAlpha=weight;bc.drawImage(image,x+1,y+1,w-2,h-2,(360-dw)/2+p.offsetX,(640-dh)/2+p.offsetY,dw,dh);
      }
      bc.globalAlpha=1;bc.globalCompositeOperation='source-over';c.save();c.globalAlpha=p.alpha;c.drawImage(blended,0,0,360,640);c.restore();
    }
    function draw(m){
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,640);const v=m?.screenVisit;canvas.hidden=!v;canvas.style.pointerEvents=busy(m)?'auto':'none';if(!v)return;
      const p=pose(v),t=v.elapsed;
      if(p.visible){c.fillStyle='rgba(2,8,15,'+(.88*ease(t/.4)*(1-ease((t-12.8)/.8)))+')';c.fillRect(0,0,360,640);sprite(p);}
      if(p.crack>0){if(crackId!==v.id){crack=makeCrack(v.id);crackId=v.id;}c.save();c.globalAlpha=p.crack;c.drawImage(crack,0,0,360,640);c.restore();if(t<PUNCH+.07){c.fillStyle='#e7fbff30';c.fillRect(0,0,360,640);}}
      canvas.style.translate=p.shake?Math.sin(t*190)*p.shake+'px '+Math.cos(t*170)*p.shake+'px':'';
    }
    return {draw,get ready(){return ready();},clear(){canvas.hidden=true;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,720,1280);canvas.style.translate='';}};
  }
  return {record,tick,cancel,busy,pose,sample,attach,ACTION_END,DURATION,PUNCH,stages};
})();
