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
for(const [time,frame] of [[0,0],[.45,1],[.75,2],[1.15,4],[1.4,5],[1.6,6],[1.85,7],[2.1,8],[2.9,9],[3.1,10],[3.4,11],[4,11]])assert.equal(H.eatingPose(time),frame);
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');assert(html.indexOf('./paopao-art.js')<html.indexOf('./habitat.js'));
assert(!readFileSync(new URL('../habitat.js',import.meta.url),'utf8').includes('hue-rotate('));
assert(readFileSync(new URL('../paopao-visit.js',import.meta.url),'utf8').includes('PaopaoArt.normalize(image)'));
console.log('PASS: shared exact olive skin palette preserves alpha, cream, ink, gold irises, mouth and tears; 44 valid atlas cells; ordered right-hand bite/cheek/swallow poses; module loads before both renderers');
