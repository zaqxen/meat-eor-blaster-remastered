/* One settings menu with explicit return destinations and confirmed run abandonment. */
const GameSettings=(()=>{
  const preferences={hardMode:false};
  let returnTo=null,pendingDifficulty=null;
  const gear=source=>`<button class="gear-button" type="button" aria-label="Settings" title="Settings" onclick="GameSettings.open('${source}')">⚙</button>`;
  const hasRun=()=>state.running&&!state.gameOverShown;
  function init(opts){preferences.hardMode=opts.hardMode===true;if(typeof opts.liteMode==='boolean')state.liteMode=opts.liteMode;}
  function open(source='auto'){
    if(state.practiceMode)return;
    pendingDifficulty=null;
    if(source==='auto')source=state.nextReady&&hasRun()?'level':hasRun()?'pause':'title';
    if(source==='shop'){const scroll=currentShopScroll(),fromLevelEnd=shopFromLevelEnd;returnTo=()=>openShop(fromLevelEnd,scroll);}
    else if(source==='level')returnTo=()=>showLevelComplete();
    else if(source==='pause')returnTo=()=>showPauseLegend();
    else returnTo=()=>renderTitleScreen();
    if(hasRun())state.paused=true;
    render();
  }
  function render(){
    const saved=readSavedCheckpoint(),mode=hasRun()?state.hardMode:saved.payload?.hardMode??preferences.hardMode;
    overlay.style.background='rgba(0,0,0,.58)';overlay.style.display='grid';
    overlay.innerHTML=`<div class="card settings-card"><h1>Settings</h1><div class="remaster-controls">
      <label>Frame rate <select aria-label="Frame rate" onchange="setRemasterFPS(this.value)"><option value="30" ${remaster.fps===30?'selected':''}>30 FPS — Classic</option><option value="60" ${remaster.fps===60?'selected':''}>60 FPS — Smooth</option></select></label>
      <label><input type="checkbox" onchange="GameSettings.setLite(this.checked)" ${state.liteMode?'checked':''}> Lite Mode</label>
      <label><input type="checkbox" onchange="setRemasterAdaptive(this.checked)" ${remaster.adaptive?'checked':''}> Adaptive effects</label>
      <label><input type="checkbox" onchange="setRemasterMotion(this.checked)" ${remaster.motion?'checked':''}> Animate scenery & advanced crosshairs</label>
      <label>Difficulty <select aria-label="Difficulty" onchange="GameSettings.requestDifficulty(this.value==='hard')"><option value="normal" ${!mode?'selected':''}>Normal Mode</option><option value="hard" ${mode?'selected':''}>Hard Mode</option></select></label>
      <p class="settings-note">Changing difficulty abandons the current run and resets its progress. Visual settings keep your progress.</p>
      </div><div class="button-row"><button onclick="GameSettings.info()">Info</button>
      ${!hasRun()&&(saved.payload||saved.invalid)?'<button onclick="GameSettings.deleteSave()">'+(saved.invalid?'Clear Bad Save':'Delete Saved Run')+'</button>':''}
      <button onclick="GameSettings.back()">Back</button></div></div>`;
  }
  function info(){
    overlay.innerHTML=`<div class="card"><h1>Info</h1><p>Tap falling meat-eors before they land. Choose Normal or Hard Mode in Settings. Bonus UFOs appear after half of some levels. The UFO is piloted by <strong>Zaqxen Rei</strong>, so it flies awkwardly, unstable, and random.</p>
      <p>Continue Saved Run restarts cleanly without live falling objects. Recorded missed targets and missed UFOs do not roll back.</p>
      <div class="button-row"><button onclick="showHelp('settings')">Help & Instructions</button><button onclick="showEncyclopedia('settings')">Encyclopedia</button><button onclick="showDeveloperInfo('settings')">About</button><button onclick="GameSettings.render()">Back to Settings</button></div></div>`;
  }
  function back(){pendingDifficulty=null;const target=returnTo;returnTo=null;(target||renderTitleScreen)();}
  function setLite(value){state.liteMode=!!value;saveRemasterGraphics();if(hasRun())saveCheckpoint('lite-mode');scavengers.sync();syncRemasterResolution();}
  function requestDifficulty(hard){
    hard=!!hard;
    const saved=readSavedCheckpoint(),active=hasRun(),current=active?state.hardMode:saved.payload?.hardMode??preferences.hardMode;
    if(hard===current){render();return;}
    if(!active&&!saved.payload){preferences.hardMode=hard;saveRemasterGraphics();render();return;}
    pendingDifficulty={hard,restart:active};
    overlay.innerHTML=`<div class="card" role="alertdialog" aria-modal="true" aria-labelledby="difficulty-confirm-title"><h1 id="difficulty-confirm-title">Change Difficulty?</h1>
      <p>This will abandon your ${active?'current':'saved'} run. Its level progress, credits, score and upgrades will be cleared.</p><p>${active?'Start again at Level 1 in':'Select'} <strong>${hard?'Hard':'Normal'} Mode</strong>?</p>
      <div class="button-row"><button onclick="GameSettings.cancelDifficulty()">Keep Current Run</button><button onclick="GameSettings.confirmDifficulty()">${active?'Abandon & Restart':'Abandon Saved Run'}</button></div></div>`;
    overlay.querySelector('button')?.focus({preventScroll:true});
  }
  function cancelDifficulty(){pendingDifficulty=null;render();}
  function confirmDifficulty(){
    if(!pendingDifficulty)return;
    const {hard,restart}=pendingDifficulty;pendingDifficulty=null;
    clearSavedCheckpoint();preferences.hardMode=hard;saveRemasterGraphics();
    if(restart){returnTo=null;startGame(hard);saveCheckpoint('difficulty-change');}
    else render();
  }
  function deleteSave(){clearSavedCheckpoint();render();showMessage('Saved run deleted.');}
  return {preferences,init,gear,open,render,info,back,setLite,requestDifficulty,cancelDifficulty,confirmDifficulty,deleteSave};
})();
