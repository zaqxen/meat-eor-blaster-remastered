/* One Paopao palette for every action and the full-screen visit. */
const PaopaoArt=(()=>{
  const BODY_COLOR='#A5A444',RGB=[165,164,68],normalized=new WeakMap(),sheets={};
  let pending=null,blend=null;
  // Select olive skin, preserving cream belly, ink, glossy eyes, pink mouth and cyan tears.
  function skin(r,g,b){return r>55&&g>55&&r/g>.7&&r/g<1.13&&b<Math.min(r,g)*.83;}
  function recolor(data){for(let i=0;i<data.length;i+=4)if(data[i+3]&&skin(data[i],data[i+1],data[i+2])){data[i]=RGB[0];data[i+1]=RGB[1];data[i+2]=RGB[2];}return data;}
  function normalize(image){
    if(normalized.has(image))return normalized.get(image);
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth||image.width;canvas.height=image.naturalHeight||image.height;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const pixels=c.getImageData(0,0,canvas.width,canvas.height);recolor(pixels.data);c.putImageData(pixels,0,0);normalized.set(image,canvas);return canvas;
  }
  function load(){
    if(pending)return pending;
    pending=fetch('./paopao-art.json').then(r=>{if(!r.ok)throw new Error('Paopao manifest unavailable');return r.json();}).then(meta=>Promise.all(meta.sheets.map(def=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>{try{if(image.naturalWidth!==def.width||image.naturalHeight!==def.height)throw new Error('Paopao atlas size mismatch');sheets[def.name.replace('paopao-','')]={...def,image:normalize(image)};resolve();}catch(e){reject(e);}};image.onerror=reject;image.src='./'+def.file;
    }))));return pending;
  }
  function draw(c,kind,pose){
    const s=sheets[kind];if(!s)return false;
    const ref=s.frames[0].bodyBounds,scale=kind==='sleep'?44/ref[2]:kind==='fountain-cry'?36/ref[2]:36/ref[3];
    // Eating must paint exactly one opaque cel; crossfading mouths creates visible leftovers.
    if(kind==='eating'){
      const index=typeof pose==='number'?Math.round(pose):pose.mix>=.5?pose.next:pose.frame;
      const f=s.frames[Math.max(0,Math.min(s.count-1,index))],[x,y,w,h]=f.rect;
      c.save();c.globalCompositeOperation='source-over';
      c.drawImage(s.image,x,y,w,h,-(f.feedingPivot||f.pivot)[0]*scale,5-f.pivot[1]*scale,w*scale,h*scale);
      c.restore();return true;
    }
    // A fixed scale preserves anticipation squash, mouth stretch and the swollen belly.
    if(!blend){blend=document.createElement('canvas');blend.width=384;blend.height=384;}
    const b=blend.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,384,384);b.setTransform(4,0,0,4,192,288);b.globalCompositeOperation='lighter';
    const a=typeof pose==='number'?Math.floor(pose):pose.frame,fraction=typeof pose==='number'?pose-a:pose.mix,next=typeof pose==='number'?(s.loop?(a+1)%s.count:Math.min(s.count-1,a+1)):pose.next;
    for(const [index,weight] of [[a%s.count,1-fraction],[next,fraction]]){
      if(!weight)continue;const f=s.frames[index],[x,y,w,h]=f.rect;b.globalAlpha=weight;
      b.drawImage(s.image,x,y,w,h,-(f.feedingPivot||f.pivot)[0]*scale,5-f.pivot[1]*scale,w*scale,h*scale);
    }
    b.globalAlpha=1;b.globalCompositeOperation='source-over';c.drawImage(blend,-48,-72,96,96);return true;
  }
  return {BODY_COLOR,skin,recolor,normalize,load,draw,get ready(){return Object.keys(sheets).length===4;}};
})();
