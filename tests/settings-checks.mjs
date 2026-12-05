import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const module=readFileSync(new URL('../settings.js',import.meta.url),'utf8');
const start=html.slice(html.indexOf('function startGame('),html.indexOf('\nfunction startLevel()'));
let saved={payload:{hardMode:false,level:8,coins:250}},writes=[],checkpoints=[],destination='',raf=0,clears=0;
const state={running:true,paused:true,gameOverShown:false,nextReady:true,level:8,hardMode:false,coins:250,score:900,liteMode:false,upgrades:{rocketSize:6,missiles:4,trailLength:7,crosshair:6},ownedEffects:['starter','ultimate'],ownedTrails:['tiny','inferno']};
const overlay={innerHTML:'',style:{},querySelector:()=>({focus(){}})};
const scope={state,overlay,shopFromLevelEnd:true,remaster:{fps:30,adaptive:true,motion:true},performance:{now:()=>100},
 readSavedCheckpoint:()=>saved,clearSavedCheckpoint:()=>{saved={};clears++},
 saveCheckpoint:reason=>checkpoints.push({reason,state:JSON.stringify(state)}),showMessage(){},
 currentShopScroll:()=>({top:120,rows:[10,20]}),openShop:(end,scroll)=>destination=JSON.stringify({end,scroll}),
 showLevelComplete:()=>destination='level',showPauseLegend:()=>destination='pause',renderTitleScreen:()=>destination='title',
 syncRemasterResolution(){},scavengers:{sync(){},reset(){}},unlockSfx(){},clearField(){},stopGameOverFireworks(){},
 document:{body:{classList:{toggle(){}}}},makeRunId:()=> 'new-run',waveTotalForLevel:()=>state.hardMode?10:8,bombQuotaForLevel:()=>state.hardMode?1:0,
 prepareUfoForLevel(){},setNextButtonVisible(){},setPauseButtonNormal(){},updateUI(){},requestAnimationFrame(){raf++},loop(){},
 remasterWrite:(key,value)=>writes.push({key,value:JSON.parse(JSON.stringify(value))})};
const saveGraphics=html.slice(html.indexOf('function saveRemasterGraphics()'),html.indexOf('window.setRemasterMotion='));
runInNewContext(module+'\n'+saveGraphics+'\n'+start+'\nglobalThis.S=GameSettings;',scope);
const S=scope.S;
S.init({hardMode:false,liteMode:true});assert(state.liteMode);
S.open('level');assert(state.paused);assert(overlay.innerHTML.includes('Frame rate'));S.back();assert.equal(destination,'level');assert.equal(state.level,8);
S.open('shop');S.info();S.render();S.back();assert.equal(destination,JSON.stringify({end:true,scroll:{top:120,rows:[10,20]}}));
S.open('pause');S.setLite(false);assert(!state.liteMode);assert.equal(state.coins,250);assert.equal(writes.at(-1).value.liteMode,false);S.back();assert.equal(destination,'pause');
S.open('level');const before=JSON.stringify(state),saveBefore=JSON.stringify(saved);
S.requestDifficulty(true);assert(overlay.innerHTML.includes('alertdialog'));assert.equal(JSON.stringify(state),before);assert.equal(JSON.stringify(saved),saveBefore);
S.cancelDifficulty();assert.equal(JSON.stringify(state),before);assert.equal(JSON.stringify(saved),saveBefore);assert.equal(clears,0);
S.setLite(true);scope.remaster.fps=60;S.requestDifficulty(true);S.confirmDifficulty();
assert.equal(clears,1);assert.equal(state.hardMode,true);assert.equal(state.level,1);assert.equal(state.coins,0);assert.equal(state.score,0);assert.equal(state.lives,5);assert.equal(state.runId,'new-run');
assert.equal(JSON.stringify(state.upgrades),JSON.stringify({rocketSize:1,missiles:1,trailLength:1,crosshair:1}));assert.equal(JSON.stringify(state.ownedEffects),'["starter"]');assert.equal(JSON.stringify(state.ownedTrails),'["tiny"]');
assert(state.liteMode);assert.equal(scope.remaster.fps,60);assert.equal(state.total,10);assert.equal(state.bombQuota,1);assert.equal(raf,0,'Restart reuses the active game loop');assert.equal(checkpoints.at(-1).reason,'difficulty-change');
state.running=false;saved={payload:{hardMode:false,level:9}};S.open('title');S.requestDifficulty(true);S.cancelDifficulty();assert(saved.payload);
S.requestDifficulty(true);S.confirmDifficulty();assert(!saved.payload);assert(S.preferences.hardMode);assert(!state.running,'Saved-only difficulty change waits for Start');
S.requestDifficulty(false);assert(!S.preferences.hardMode);assert(!overlay.innerHTML.includes('alertdialog'),'No run to abandon');
const title=html.slice(html.indexOf('function titleScreenHtml()'),html.indexOf('function renderTitleScreen()'));
assert(title.includes('GameSettings.gear("title")'));assert(!title.includes('Tap falling meat-eors'));assert(!title.includes('showRemasterSettings'));assert(!html.includes('lite-mode-shop-control"><span>Lite Mode'));
assert(html.includes('GameSettings.gear("level")'));assert(html.includes('./settings.js'));
console.log('PASS: settings return paths, preserved progress, persistent visuals, confirmation/cancel, full difficulty reset, saved-run handling, starter loadout and one game loop');
