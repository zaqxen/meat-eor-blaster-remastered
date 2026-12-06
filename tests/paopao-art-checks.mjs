import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../paopao-art.js',import.meta.url),'utf8');
const A=new Function(source+';return PaopaoArt')();
const H=new Function(readFileSync(new URL('../habitat.js',import.meta.url),'utf8')+';return MeatHabitat')();
assert.equal(A.BODY_COLOR,'#A5A444');
const colors=[[187,185,107,255],[102,97,28,128],[171,165,51,255],[245,228,211,255],[15,11,6,255],[230,180,50,255],[230,80,110,255],[80,220,250,255],[187,185,107,0]];
const pixels=new Uint8ClampedArray(colors.flat());A.recolor(pixels);
for(let i=0;i<3;i++)assert.deepEqual([...pixels.slice(i*4,i*4+4)],[165,164,68,colors[i][3]]);
for(let i=3;i<colors.length;i++)assert.deepEqual([...pixels.slice(i*4,i*4+4)],colors[i]);
const meta=JSON.parse(readFileSync(new URL('../paopao-art.json',import.meta.url)));
assert.equal(meta.bodyColor,A.BODY_COLOR);
for(const s of meta.sheets){assert.equal(s.count,s.name.includes('sleep')?8:12);assert.equal(s.frames.length,s.count);for(const f of s.frames){const [x,y,w,h]=f.rect;assert(x>=0&&y>=0&&x+w<=s.width&&y+h<=s.height);assert(f.pivot[0]>0&&f.pivot[1]>0);}assert(readFileSync(new URL('../'+s.file,import.meta.url)).length>0);}
// At both render rates, poses settle promptly, all story beats remain reachable,
// and reverse chewing blends only the requested pair rather than traversing the atlas.
for(const fps of [30,60]){
 const seen=new Set();let chewingChanges=0,last=-1;
 for(let i=0;i<3.6*fps;i++){
  const t=i/fps,p=H.eatingPose(t);assert(p.mix>=0&&p.mix<=1);assert(p.frame>=0&&p.next<12);
  const dominant=p.mix>.5?p.next:p.frame;seen.add(dominant);
  if(t>.6&&t<2.8&&dominant!==last)chewingChanges++;last=dominant;
 }
 assert.equal(seen.size,12);assert(chewingChanges>=18,'Munches have a brisk rhythm at '+fps+' FPS');
}
assert.deepEqual(H.eatingPose(.74),{frame:5,next:5,mix:0});
assert.equal(H.eatingPose(1.13).frame,8);assert.equal(H.eatingPose(1.13).next,7);
assert.equal(H.eatingPose(3).frame,9);assert.equal(H.eatingPose(3.12).frame,10);assert.equal(H.eatingPose(3.3).frame,11);
for(const f of meta.sheets.find(s=>s.name==='paopao-eating').frames){assert(f.feedingPivot);assert.equal(f.feedingPivot[1],f.pivot[1]);}

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert(html.indexOf('./paopao-art.js')<html.indexOf('./habitat.js'));
assert(!readFileSync(new URL('../habitat.js',import.meta.url),'utf8').includes('hue-rotate('));
assert(readFileSync(new URL('../paopao-visit.js',import.meta.url),'utf8').includes('PaopaoArt.normalize(image)'));
console.log('PASS: shared exact olive skin palette preserves alpha, cream, ink, gold irises, mouth and tears; 44 valid atlas cells; ordered right-hand bite/cheek/swallow poses; module loads before both renderers');
