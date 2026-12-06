import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('../paopao-art.js',import.meta.url),'utf8');
const sheet=JSON.parse(readFileSync(new URL('../paopao-art.json',import.meta.url))).sheets.find(s=>s.name==='paopao-eating');
const context=()=>({globalAlpha:1,drawImage(){},setTransform(){},clearRect(){},getImageData(){return {data:new Uint8ClampedArray(4)}},putImageData(){}});
const document={createElement(){return {width:0,height:0,getContext:context}}};
class Image {naturalWidth=sheet.width;naturalHeight=sheet.height;set src(value){queueMicrotask(()=>this.onload())}}
const art=new Function('document','Image','fetch',source+';return PaopaoArt')(document,Image,async()=>({ok:true,json:async()=>({sheets:[sheet]})}));
await art.load();let comparisons=0;
for(let frame=0;frame<12;frame++)for(const mix of [0,.25,.5,.75]){
 const calls=[],c={globalAlpha:1,save(){},restore(){},drawImage(...args){calls.push(args)}};
 art.draw(c,'eating',{frame,next:(frame+1)%12,mix});
 assert.equal(calls.length,1,'Exactly one eating cel is painted');
 assert.equal(calls[0][0].width,sheet.width,'Draw the normalized atlas directly, never a crossfaded canvas');
 assert.deepEqual(calls[0].slice(1,5),sheet.frames[mix>=.5?(frame+1)%12:frame].rect);
 assert.equal(c.globalAlpha,1,'No translucent previous-frame layer');comparisons++;
}
console.log('PASS: '+comparisons+' eating transitions paint exactly one full-opacity cel, including legacy fractional inputs');
