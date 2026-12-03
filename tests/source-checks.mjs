import {readFileSync} from "node:fs";
function runChecks(html){
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
  if(!scripts.length)throw Error("No inline game script found");
  for(const js of scripts)new Function(js);
  const between=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x+a.length);if(x<0||y<0)throw Error("Missing source anchor "+a);return html.slice(x,y)};
  const coordinates=between("function viewportWidth(){","function aimFromClient(");
  const hit=between("function targetAtPoint(","function handleGameTap(");
  const variants=between("function chooseMeatVisual(","function recordRemasterDiscovery(");
  let rect={left:50,top:30,width:360,height:640};
  const game={getBoundingClientRect:()=>rect},state={objects:[],ufos:[]},remaster={rng:42};
  const api=new Function("game","state","remaster",coordinates+hit+variants+"return {viewportWidth,viewportHeight,logicalPointer,targetAtPoint,chooseMeatVisual};")(game,state,remaster);
  let checks=0;
  const assert=(value,label)=>{if(!value)throw Error(label);checks++};
  assert(api.viewportWidth()===360&&api.viewportHeight()===640,"Logical 360 x 640 playfield");
  for(const scale of [.5,1,1.5,2]){
    rect={left:50,top:30,width:360*scale,height:640*scale};
    for(const [x,y] of [[0,0],[180,320],[360,640],[20,575]]){
      const p=api.logicalPointer(50+x*scale,30+y*scale);
      assert(Math.abs(p.x-x)<1e-7&&Math.abs(p.y-y)<1e-7,"Scaled input mapping");
    }
  }
  const meat={x:20,y:20,size:42,type:"meat"},bomb={x:20,y:20,size:42,type:"bomb"},ufo={x:20,y:20,shields:2};
  state.objects=[meat,bomb];state.ufos=[ufo];
  assert(api.targetAtPoint(35,35).kind==="bomb","Bomb priority");
  bomb.counted=true;assert(api.targetAtPoint(35,35).kind==="ufo","UFO priority");
  ufo.destroyed=true;assert(api.targetAtPoint(35,35).kind==="meat","Meat target");
  assert(api.targetAtPoint(200,300)===null,"Empty tap");
  const seen=new Set();
  for(let i=0;i<100;i++)for(const [reward,emoji] of [[3,"🥩"],[3,"🍗"],[3,"🍖"],[5,"🥓"]]){
    const v=api.chooseMeatVisual({type:"meat",reward,emoji});seen.add(v);
    assert((reward===5?["ham","bacon"]:["steak","meatball","chicken","sausage"]).includes(v),"Reward category mapping");
  }
  assert(seen.size===6,"All six variants reachable");
  assert(html.includes("Math.random() < 0.68"),"Original reward probability retained");
  assert(html.includes("reward: isBomb ? 0 : standardReward ? 3 : 5"),"Original reward amounts retained");
  assert(html.includes("Math.max(1,state.cycle)-1)%6"),"Terrain rotates by cycle");
  assert(html.includes("function remasterFxSprite("),"Cached effect sprite generator");
  const choose=new Function(between("function chooseRenderScale(","function remasterRenderScale(")+"return chooseRenderScale;")();
  for(const [scale,dpr,lite,q,adaptive,expected] of [[1,1,false,1,true,1],[1,3,false,1,true,3],[2,1,false,1,true,2],[2,2,false,1,true,3],[.5,2,false,1,true,1],[1.2,2,false,1,true,2.5],[1,3,true,1,true,1],[1,3,false,.4,true,1],[1,3,false,.6,true,2],[1,3,false,.3,false,3]])assert(choose(scale,dpr,lite,q,adaptive)===expected,"Physical backing resolution");
  const resize=new Function(between("function resizeLogicalCanvas(","function syncRemasterResolution(")+"return resizeLogicalCanvas;")();
  const ctx={canvas:{width:360,height:640},setTransform(...args){this.transform=args;}};
  resize(ctx,360,640,3);
  assert(ctx.canvas.width===1080&&ctx.canvas.height===1920,"3x physical canvas");
  assert(ctx.transform[0]===3&&ctx.transform[3]===3,"Logical transform retained");
  resize(ctx,360,640,1);
  assert(ctx.canvas.width===360&&ctx.canvas.height===640,"Lite backing canvas");
  const launcher=new Function("remaster",between("function launcherGeometry(","function renderApprovedLauncher(")+"return {launcherGeometry,rocketVisualPosition};")({approved:true});
  const geometry=launcher.launcherGeometry(360,640);
  assert(geometry.baseX+geometry.baseW/2===geometry.x,"Base centered on pivot");
  assert(geometry.barrelW-16===geometry.muzzle,"Muzzle aligned to barrel");
  const rocket={x:180,y:566,tx:180,ty:180,launchedAt:100};
  const start=launcher.rocketVisualPosition(rocket,100,360,640);
  const end=launcher.rocketVisualPosition(rocket,200,360,640);
  assert(Math.abs(start.x-180)<1e-6&&Math.abs(start.y-(geometry.y-geometry.muzzle))<1e-6,"Visual rocket starts at muzzle");
  assert(end.x===rocket.x&&end.y===rocket.y,"Visual rocket returns to simulation trajectory");
  assert(html.includes('image.src="./world-launcher.webp"'),"World atlas integration");
  return {checks,variants:[...seen],inlineScripts:scripts.length};
}

const result=runChecks(readFileSync(new URL("../index.html",import.meta.url),"utf8"));
console.log(JSON.stringify(result,null,2));
