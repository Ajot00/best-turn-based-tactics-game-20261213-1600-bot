// BELLWARD main: phases, input, turn order, campaign, camp, screenshot
// scenes. Player phase (move + 1 action per warden, any order, undo move
// before acting), then the telegraphed enemy phase resolves honestly.
import { WARDENS, UPGRADES, TERRAIN } from './units.js';
import { MISSIONS } from './missions.js';
import { W,H,dist,key,moveField,attackTiles,forecast,computeIntents,enemyAct,
  applyRing,ringRadius,wraithUnit,unitAt,bellAt,inRangeBand,losClear } from './engine.js';
import { drawBoard,tileAtPixel,ringGhosts } from './render.js';
import { sfx } from './audio.js';

const $=id=>document.getElementById(id);
const canvas=$('board'), ctx=canvas.getContext('2d');
let save=JSON.parse(localStorage.getItem('bellward')||'null')||
  { unlocked:1, stars:{}, renown:60, upgrades:{} };
const persist=()=>localStorage.setItem('bellward',JSON.stringify(save));
let state=null, view={time:0,floaters:[]}, selected=null, hover=null, undoSnap=null, busy=false;
const logLines=[];
function log(html){ logLines.unshift(html); $('log').innerHTML=logLines.slice(0,6).join('<br>'); }

function startMission(n,preset){
  const m=MISSIONS[n-1];
  const bellHp=m.bellHp+(save.upgrades.plate?8:0);
  state={ mission:m, rows:m.rows, turn:1, phase:'player', bellRecharge:0, drawTo:null,
    bells:[{x:m.bell[0],y:m.bell[1],hp:bellHp,maxHp:bellHp,isBell:true,name:'Village Bell'}],
    units:[], seized:new Set(), over:false };
  if(m.bell2) state.bells.push({x:m.bell2[0],y:m.bell2[1],hp:bellHp,maxHp:bellHp,isBell:true,name:'Second Bell'});
  WARDENS.forEach((d,i)=>{
    const [x,y]=m.wardens[i];
    state.units.push({ ...d, side:'warden', x, y, maxHp:d.hp+(save.upgrades.heart?4:0),
      hp:d.hp+(save.upgrades.heart?4:0), acted:false, moved:false, stun:0 });
  });
  for(const [kind,x,y] of m.enemies) state.units.push(wraithUnit(kind,x,y));
  selected=null; undoSnap=null; view.floaters=[]; logLines.length=0;
  if(preset) preset(state);
  computeIntents(state,save.upgrades);
  log('<b>Mission '+m.n+': '+m.name+'.</b> '+m.objective+'.');
  refresh();
}
function wardens(){ return state.units.filter(u=>u.side==='warden'&&u.hp>0); }
function wraiths(){ return state.units.filter(u=>u.side==='wraith'&&u.hp>0); }
function initiativeOrder(){
  return [...wardens(),...wraiths()].sort((a,b)=>
    (b.move-a.move)||(a.side===b.side?0:a.side==='warden'?-1:1));
}
function refresh(){
  const m=state.mission, bell=state.bells[0];
  $('hud-mission').textContent='MISSION '+m.n+'/8';
  $('hud-turn').textContent='TURN '+state.turn;
  $('hud-bell').textContent='BELL '+Math.max(0,bell.hp)+'/'+bell.maxHp+
    (state.bells[1]?' + '+Math.max(0,state.bells[1].hp)+'/'+state.bells[1].maxHp:'');
  $('objective').innerHTML=m.name+' — '+m.objective+
    '<small>Par '+m.par+' turns · Wardens alive '+wardens().length+'/4 · Wraiths left '+
    wraiths().length+' · Bell recharge '+(state.bellRecharge?state.bellRecharge+' turn(s)':'READY')+'</small>';
  const order=initiativeOrder();
  $('initiative').innerHTML='<span class="cap">TURN<br>ORDER</span>'+order.map(u=>{
    const now=selected===u||(state.phase==='enemy'&&view.acting===u);
    const short=u.side==='warden'?u.name:({eater:'Eater',cantor:'Cantor'}[u.kind]||u.name.split(' ').pop());
    return '<div class="chip '+u.side+(now?' now':'')+(u.acted?' done':'')+'" title="'+
      u.name+' '+u.hp+'/'+u.maxHp+' HP">'+short+
      (u.stun?' <span class="stun">STUN</span>':'')+'</div>';
  }).join('');
  $('btn-end').textContent=state.phase==='player'?'END TURN':'WRAITHS ACT';
  view.selected=selected;
  view.moveTiles=null; view.attackTiles=null; view.ring=null;
  if(selected&&!selected.acted&&state.phase==='player'){
    if(!selected.moved) view.moveTiles=moveField(state,selected,save.upgrades).tiles;
    view.attackTiles=attackTiles(state,selected);
    const bellNear=state.bells.find(b=>b.hp>0&&dist(b,selected)<=1);
    if(bellNear&&state.bellRecharge===0){
      const radius=ringRadius(selected,save.upgrades);
      view.ring={bell:bellNear,radius,targets:ringGhosts(state,bellNear,radius)};
    }
  }
  view.hoverTarget=hover?unitAt(state,hover.x,hover.y):null;
  if(view.hoverTarget&&view.hoverTarget.side!=='wraith') view.hoverTarget=null;
  renderForecast(); renderActions();
}
function tileLine(){
  if(!hover) return '';
  const bell=bellAt(state,hover.x,hover.y);
  if(bell) return '<div class="tileline">Tile: '+bell.name+' '+bell.hp+'/'+bell.maxHp+
    ' - ring it from beside it</div>';
  const t=TERRAIN[state.rows[hover.y][hover.x]];
  const bits=[t.name];
  if(t.cover) bits.push('cover -'+t.cover);
  if(t.high) bits.push('ranged +2 damage');
  if(t.cost>=99) bits.push('impassable');
  else if(t.cost>1) bits.push('move cost '+t.cost);
  return '<div class="tileline">Tile: '+bits.join(' · ')+'</div>';
}
function renderForecast(){
  const el=$('forecast');
  const target=hover&&unitAt(state,hover.x,hover.y);
  if(selected&&view.ring&&state.phase==='player'&&
     !(target&&target.side==='wraith'&&inRangeBand(selected,target.x,target.y))){
    const tg=view.ring.targets, pushed=tg.filter(g=>g.moved).length;
    const recharge=save.upgrades.echo?1:2;
    el.innerHTML='<h3>RING PREVIEW - EXACT, NO DICE</h3>'+
      '<div class="big">'+selected.name+' rings the bell</div>'+
      (tg.length?'<p>'+tg.map(g=>g.unit.name+(g.moved?' is pushed back':' holds its tile')+
        ', <b>STUNNED</b>').join('. ')+'.</p>'
        :'<p>No wraith inside radius '+view.ring.radius+'. Ringing now only draws intent.</p>')+
      '<p>Next turn every intent turns on '+selected.name+'.</p>'+
      '<div class="plate">RING \u2192 '+pushed+' PUSHED \u2022 '+tg.length+
      ' STUNNED<br><small>recharge '+recharge+' turns</small></div>'+tileLine();
    return;
  }
  if(selected&&target&&target.side==='wraith'&&inRangeBand(selected,target.x,target.y)){
    const f=forecast(state,selected,target,save.upgrades);
    el.innerHTML='<h3>FORECAST - EXACT, NO DICE</h3><div class="big">'+selected.weapon+' '+
      f.dmg+' &rarr; '+target.name+(f.kill?' <span class="kill">KILL</span>':'')+'</div>'+
      '<p>'+target.name+' HP '+target.hp+' &rarr; '+Math.max(0,target.hp-f.dmg)+
      (f.counter?' · counter '+f.counter+' back':' · no counter')+
      (f.notes.length?' · '+f.notes.join(', '):'')+
      (selected.push&&!target.pushImmune?' · pushes it back 1, intent redraws':'')+'</p>'+tileLine();
    return;
  }
  if(selected){
    el.innerHTML='<h3>'+selected.name.toUpperCase()+' THE '+selected.role.toUpperCase()+'</h3>'+
      '<div class="big">'+selected.weapon+' '+selected.dmg+' · Move '+selected.move+
      ' · Range '+selected.range[0]+'-'+selected.range[1]+'</div><p>'+selected.note+
      (selected.moved?' Moved.':' Blue tiles: move.')+
      (selected.acted?' Acted.':' Red outlines: strike.')+'</p>'+tileLine();
    return;
  }
  el.innerHTML='<h3>READ THE ARROWS</h3><div class="big">Red arrow = next hit</div>'+
    '<p>The badge is the exact damage. Arrows aimed at the bell or at your '+
    'active warden are drawn full; a red chevron marks the rest. Push, stun, '+
    'or RING the bell to rewrite the turn.</p>'+tileLine();
}
function renderActions(){
  const el=$('actions'); el.innerHTML='';
  const mk=(id,text,fn,disabled)=>{ const b=document.createElement('button');
    b.id=id; b.textContent=text; b.disabled=!!disabled; b.onclick=fn; el.appendChild(b); };
  if(!selected||state.phase!=='player'||selected.acted){
    mk('btn-hint',selected?'Pick another warden (Tab)':'Click a warden to command',()=>{},true);
    return;
  }
  const bellNear=state.bells.find(b=>b.hp>0&&dist(b,selected)<=1);
  mk('btn-ring','RING THE BELL'+(state.bellRecharge?' (recharge '+state.bellRecharge+')':''),
    doRing,!bellNear||state.bellRecharge>0);
  if(selected.healer) mk('btn-heal','Heal ally +'+(save.upgrades.salve?9:6),doHeal);
  if(selected.id==='wren') mk('btn-swap','Swap with nearest ally',doSwap);
  mk('btn-wait','Wait',()=>{ selected.acted=true; selected.moved=true; afterAction(); });
}
function afterAction(){
  computeIntents(state,save.upgrades);
  if(checkEnd()) return;
  if(wardens().every(w=>w.acted)) { refresh(); setTimeout(endTurn,450); return; }
  const next=wardens().find(w=>!w.acted);
  if(next&&selected.acted) selected=next;
  refresh();
}
function doRing(){
  const events=[];
  if(applyRing(state,selected,save.upgrades,events)){
    sfx.bell();
    for(const e of events) if(e.type==='ringhit')
      view.floaters.push({x:e.unit.x,y:e.unit.y,text:'PUSHED + STUN',color:'#fde68a'});
    log('<b>'+selected.name+' RINGS the bell!</b> Wraiths pushed back and stunned. '+
      'Next turn every intent turns on '+selected.name+'.');
    selected.acted=true; afterAction();
  }
}
function doHeal(){
  const ally=wardens().filter(w=>w!==selected&&dist(w,selected)<=1&&w.hp<w.maxHp)
    .sort((a,b)=>a.hp-b.hp)[0];
  if(!ally){ log('No wounded ally beside Sef.'); return; }
  const amt=Math.min(save.upgrades.salve?9:6,ally.maxHp-ally.hp);
  ally.hp+=amt; sfx.heal();
  view.floaters.push({x:ally.x,y:ally.y,text:'+'+amt+' HP',color:'#5eead4'});
  log('<b>Sef heals '+ally.name+' +'+amt+'.</b>');
  selected.acted=true; afterAction();
}
function doSwap(){
  const ally=wardens().filter(w=>w!==selected).sort((a,b)=>dist(a,selected)-dist(b,selected))[0];
  if(!ally) return;
  [selected.x,ally.x]=[ally.x,selected.x]; [selected.y,ally.y]=[ally.y,selected.y];
  sfx.step(); log('<b>Wren swaps with '+ally.name+'.</b>');
  selected.acted=true; afterAction();
}
function strike(attacker,target){
  const f=forecast(state,attacker,target,save.upgrades);
  target.hp-=f.dmg; sfx.hit();
  view.floaters.push({x:target.x,y:target.y,text:'-'+f.dmg+(f.kill?' KILL':''),color:'#fca5a5'});
  log('<b>'+attacker.name+' hits '+target.name+' for '+f.dmg+'.</b>'+
    (f.kill?' It dissolves.':''));
  if(attacker.push&&target.hp>0&&!target.pushImmune){
    const dx=Math.sign(target.x-attacker.x),dy=Math.sign(target.y-attacker.y);
    const nx=target.x+dx,ny=target.y+dy;
    if(nx>=0&&ny>=0&&nx<W&&ny<H&&!unitAt(state,nx,ny)&&!bellAt(state,nx,ny)&&
       state.rows[ny][nx]!=='W'&&state.rows[ny][nx]!=='#'){ target.x=nx; target.y=ny;
      log('Pushed back - its intent arrow redraws.'); }
  }
  if(target.hp<=0&&target.explodes){
    for(const u of state.units.filter(u=>u.hp>0&&dist(u,target)<=1)){
      u.hp-=4; view.floaters.push({x:u.x,y:u.y,text:'BLAST -4',color:'#fdba74'});
    }
    log('<b>Ember Imp explodes!</b> 4 damage to everything beside it.');
  }
  if(f.counter&&target.hp>0){ attacker.hp-=f.counter;
    view.floaters.push({x:attacker.x,y:attacker.y,text:'COUNTER -'+f.counter,color:'#fca5a5'}); }
  attacker.acted=true;
}
function endTurn(){
  if(state.over||busy) return;
  busy=true; state.phase='enemy'; selected=null; refresh();
  const queue=wraiths().slice();
  const step=()=>{
    const e=queue.shift();
    if(!e){ finishEnemyPhase(); return; }
    view.acting=e;
    const events=[]; enemyAct(state,e,save.upgrades,events);
    for(const ev of events){
      if(ev.type==='hit'){ sfx.hit();
        view.floaters.push({x:ev.to.x,y:ev.to.y,text:'-'+ev.dmg,color:'#fca5a5'});
        log('<b>'+ev.from.name+' hits '+(ev.bell?'the BELL':ev.to.name)+' for '+ev.dmg+'.</b>'); }
      if(ev.type==='toll'){ sfx.counterbell(); log('<b>The Hollow Cantor tolls its counter-bell!</b> Wardens beside it are stunned.'); }
      if(ev.type==='stunskip') log(e.name+' is stunned and loses its turn.');
    }
    refresh();
    if(checkEnd()){ busy=false; return; }
    setTimeout(step,420);
  };
  setTimeout(step,350);
}
function finishEnemyPhase(){
  busy=false; view.acting=null; state.phase='player'; state.turn++;
  state.drawTo=null;
  if(state.bellRecharge>0) state.bellRecharge--;
  for(const w of wardens()){ w.acted=w.stun>0; w.moved=false; if(w.stun>0)w.stun--; }
  computeIntents(state,save.upgrades);
  log('<b>Turn '+state.turn+'.</b> Read the new arrows.');
  if(!checkEnd()){ selected=wardens().find(w=>!w.acted)||null; refresh(); }
}
function checkEnd(){
  if(state.over) return true;
  const m=state.mission;
  const bellDead=state.bells.some(b=>b.hp<=0);
  const squadDead=wardens().length===0;
  let win=false;
  if(m.type==='rout') win=wraiths().length===0;
  if(m.type==='piper') win=!wraiths().some(u=>u.kind==='piper');
  if(m.type==='boss') win=!wraiths().some(u=>u.boss);
  if(m.type==='defend'||m.type==='survive') win=state.turn>m.turns;
  if(m.type==='escort') win=wardens().some(w=>state.rows[w.y][w.x]==='G');
  if(m.type==='seize'){
    for(const w of wardens()) if(state.rows[w.y][w.x]==='S') state.seized.add(key(w.x,w.y));
    win=state.seized.size>=2;
  }
  if(bellDead||squadDead){ state.over=true; showEnd(false,bellDead?'The bell fell silent.':'The wardens fell.'); return true; }
  if(win){ state.over=true; showEnd(true,''); return true; }
  return false;
}
function showEnd(won,cause){
  const m=state.mission, bell=state.bells[0];
  let stars=0, renown=0;
  if(won){
    stars=1+(state.turn<=m.par?1:0)+(bell.hp>=bell.maxHp*0.75?1:0);
    renown=20+stars*10+Math.max(0,bell.hp);
    save.stars[m.n]=Math.max(save.stars[m.n]||0,stars);
    save.renown+=renown;
    save.unlocked=Math.max(save.unlocked,Math.min(8,m.n+1));
    persist(); sfx.win();
  } else sfx.lose();
  $('overlay').hidden=false;
  $('overlay').innerHTML='<div class="sheet"><h1>'+(won?'THE BELL STILL RINGS':'SILENCE')+'</h1>'+
    '<h2>Mission '+m.n+'/8 · '+m.name+'</h2>'+
    (won?'<div class="bigstars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div>'+
      '<p>Turns '+state.turn+' vs par '+m.par+' · Bell HP kept '+bell.hp+'/'+bell.maxHp+
      ' · Renown earned +'+renown+' (bank '+save.renown+')</p>'
      :'<p>'+cause+' The wraiths keep the night - this time.</p>')+
    '<div class="row"><button id="ov-retry">Retry mission</button>'+
    (won&&m.n<8?'<button id="ov-next">Next mission '+(m.n+1)+'</button>':'')+
    '<button id="ov-camp">Camp - spend Renown</button>'+
    '<button id="ov-map">Campaign map</button></div></div>';
  $('ov-retry').onclick=()=>{$('overlay').hidden=true;startMission(m.n);};
  const nx=$('ov-next'); if(nx) nx.onclick=()=>{$('overlay').hidden=true;startMission(m.n+1);};
  $('ov-camp').onclick=showCamp; $('ov-map').onclick=showMap;
  refresh();
}
function showMap(){
  $('overlay').hidden=false;
  $('overlay').innerHTML='<div class="sheet"><h1>BELLWARD</h1>'+
    '<h2>8 missions - defend the bells, end the Hollow Cantor · Renown '+save.renown+'</h2>'+
    '<p>Four wardens, one golden bell per map, wraiths that show their '+
    'intent before they strike. RING the bell to push and stun the night back.</p>'+
    '<div class="mapgrid">'+MISSIONS.map(m=>{
      const locked=m.n>save.unlocked, st=save.stars[m.n]||0;
      return '<div class="mission'+(locked?' locked':'')+'" data-n="'+m.n+'">'+
        '<div class="num">MISSION '+m.n+'/8</div><h3>'+m.name+'</h3><p>'+m.objective+
        '</p><p>Par '+m.par+' turns</p><div class="stars">'+'★'.repeat(st)+'☆'.repeat(3-st)+'</div></div>';
    }).join('')+'</div><p>Click a warden, click a blue tile to move, click a bracketed '+
    'wraith to strike. Space ends the turn, Tab cycles wardens, R restarts. '+
    'The forecast is exact - what it says is what lands.</p>'+
    '<div class="row"><button id="ov-camp">Camp - spend Renown ('+
    save.renown+')</button></div></div>';
  document.querySelectorAll('.mission').forEach(el=>{
    el.onclick=()=>{ const n=+el.dataset.n;
      if(n<=save.unlocked){ $('overlay').hidden=true; startMission(n); } };
  });
  $('ov-camp').onclick=showCamp;
}
function showCamp(){
  $('overlay').hidden=false;
  $('overlay').innerHTML='<div class="sheet"><h1>Warden Camp</h1>'+
    '<h2>Spend Renown - bank '+save.renown+' · upgrades are permanent</h2>'+
    '<div class="campgrid">'+UPGRADES.map(u=>{
      const owned=save.upgrades[u.id];
      return '<div class="upgrade"><h3>'+u.name+'</h3><p>'+u.note+'</p>'+
        '<p class="nums">'+u.before+' &rarr; '+u.after+'</p>'+
        '<button data-id="'+u.id+'" '+(owned||save.renown<u.cost?'disabled':'')+'>'+
        (owned?'OWNED':'Buy - '+u.cost+' Renown')+'</button></div>';
    }).join('')+'</div><div class="row"><button id="ov-map">Campaign map</button></div></div>';
  document.querySelectorAll('.upgrade button').forEach(b=>{
    b.onclick=()=>{ const u=UPGRADES.find(x=>x.id===b.dataset.id);
      if(save.renown>=u.cost&&!save.upgrades[u.id]){
        save.renown-=u.cost; save.upgrades[u.id]=true; persist(); sfx.heal(); showCamp(); } };
  });
  $('ov-map').onclick=showMap;
}
// ---- input ----
canvas.addEventListener('mousemove',e=>{
  const r=canvas.getBoundingClientRect();
  hover=tileAtPixel(e.clientX-r.left,e.clientY-r.top);
  view.cursor=hover;
  view.hoverTarget=unitAt(state,hover.x,hover.y);
  if(view.hoverTarget&&view.hoverTarget.side!=='wraith') view.hoverTarget=null;
  renderForecast();
});
canvas.addEventListener('click',e=>{
  if(busy||state.over||state.phase!=='player') return;
  const r=canvas.getBoundingClientRect();
  const t=tileAtPixel(e.clientX-r.left,e.clientY-r.top);
  clickTile(t.x,t.y);
});
function clickTile(x,y){
  const u=unitAt(state,x,y);
  if(selected&&!selected.acted&&u&&u.side==='wraith'&&inRangeBand(selected,x,y)&&
     (!selected.ranged||losClear(state,selected,u))){
    strike(selected,u); afterAction(); return;
  }
  if(u&&u.side==='warden'&&!u.acted){ selected=u; sfx.select(); refresh(); return; }
  if(selected&&!selected.moved&&!selected.acted){
    const field=moveField(state,selected,save.upgrades);
    if(field.tiles.has(key(x,y))&&(x!==selected.x||y!==selected.y)){
      undoSnap={unit:selected,x:selected.x,y:selected.y};
      selected.x=x; selected.y=y; selected.moved=true; sfx.step();
      computeIntents(state,save.upgrades); refresh(); return;
    }
  }
  if(u&&u.side==='warden'){ selected=u; refresh(); }
}
document.addEventListener('keydown',e=>{
  if(e.key===' '){ e.preventDefault(); endTurn(); }
  else if(e.key==='Escape'){ selected=null; refresh(); }
  else if(e.key==='Tab'){ e.preventDefault();
    const open=wardens().filter(w=>!w.acted);
    if(open.length) selected=open[(open.indexOf(selected)+1)%open.length];
    refresh(); }
  else if(e.key==='r'||e.key==='R'){ $('overlay').hidden=true; startMission(state.mission.n); }
  else if(e.key.startsWith('Arrow')){
    view.cursor=view.cursor||{x:4,y:4};
    if(e.key==='ArrowLeft')view.cursor.x=Math.max(0,view.cursor.x-1);
    if(e.key==='ArrowRight')view.cursor.x=Math.min(W-1,view.cursor.x+1);
    if(e.key==='ArrowUp')view.cursor.y=Math.max(0,view.cursor.y-1);
    if(e.key==='ArrowDown')view.cursor.y=Math.min(H-1,view.cursor.y+1);
    hover=view.cursor; renderForecast();
  }
  else if(e.key==='Enter'&&view.cursor) clickTile(view.cursor.x,view.cursor.y);
});
$('btn-end').onclick=endTurn;
$('btn-restart').onclick=()=>{$('overlay').hidden=true;startMission(state.mission.n);};
$('btn-map').onclick=showMap;
$('btn-help').onclick=showTerrain;
function showTerrain(){
  $('overlay').hidden=false;
  const card=(cls,name,text)=>'<div class="legendcard"><h3><b class="lg '+cls+'"></b>'+name+'</h3><p>'+text+'</p></div>';
  $('overlay').innerHTML='<div class="sheet"><h1>Terrain</h1>'+
    '<h2>Forecast is exact - no dice, no hit chance</h2><div class="legendgrid">'+
    card('meadow','Meadow','Open ground. No cover, move cost 1.')+
    card('forest','Forest','Cover -2 damage taken, move cost 2. Wren ignores the cost.')+
    card('high','High ground','Raised plateau. Ranged attacks from here deal +2 damage.')+
    card('rubble','Rubble','Half cover: -1 damage taken, move cost 1.')+
    card('water','Water','Impassable. Smoke Wisps fly over it.')+
    card('wall','Wall','Blocks movement and line of sight.')+
    '</div><p>Red arrows are honest intents with exact damage badges. '+
    'Push a wraith and its arrow redraws live. RING the bell beside a warden '+
    'to push and stun every wraith in radius; the bell then recharges and '+
    'every intent turns on the ringer.</p>'+
    '<div class="row"><button id="ov-close">Back to the bell</button></div></div>';
  $('ov-close').onclick=()=>{$('overlay').hidden=true;};
}
$('btn-mute').onclick=()=>{ $('btn-mute').textContent=sfx.toggleMute()?'Muted':'Sound'; };
$('btn-undo').onclick=()=>{
  if(undoSnap&&!undoSnap.unit.acted){
    undoSnap.unit.x=undoSnap.x; undoSnap.unit.y=undoSnap.y;
    undoSnap.unit.moved=false; undoSnap=null;
    computeIntents(state,save.upgrades); refresh();
  }
};
// ---- screenshot scenes: honest mid-game states, numbers reconciled ----
const scene=new URLSearchParams(location.search).get('scene');
function presetCover(s){
  // One cause-effect chain: Sef beside the bell, gold wave rolling out,
  // two wraiths about to be pushed to their ghost tiles and stunned.
  // Mission 7, turn 5 of 8. Bell 18/24 = 24 - 6 (one Bell-Eater hit).
  s.turn=5; s.bells[0].hp=18;
  const by=id=>s.units.find(u=>u.id===id);
  by('mara').x=3; by('mara').y=5;
  by('tobin').x=5; by('tobin').y=2;              // on high ground
  by('sef').x=4; by('sef').y=5; by('sef').moved=true;  // stepped in beside the bell
  by('wren').x=6; by('wren').y=5;
  const eater=s.units.find(u=>u.kind==='eater'); eater.x=6; eater.y=4; // intent: bell -6, ghost (7,4)
  const hound=s.units.find(u=>u.kind==='hound'&&u.x===1); hound.x=3; hound.y=3; // intent: bell -3, ghost (2,3)
  const archer=s.units.find(u=>u.kind==='archer'); archer.x=9; archer.y=2;
  const wisp=s.units.find(u=>u.kind==='wisp'); wisp.x=9; wisp.y=0;
  const brute=s.units.find(u=>u.kind==='brute'); brute.x=1; brute.y=6;
  setTimeout(()=>{ selected=by('sef'); hover={x:4,y:4}; refresh();
    log('<b>Bell-Eater hit the bell for 6.</b> Sef stepped in to answer.'); },30);
}
function presetDefend(s){
  // Mission 2, turn 3: Mara's move field + spear forecast on the hound,
  // Bell-Eater arrow on the bell. Bell untouched at 24/24.
  s.turn=3; s.bells[0].hp=24;
  const by=id=>s.units.find(u=>u.id===id);
  by('mara').x=7; by('mara').y=3; by('tobin').x=8; by('tobin').y=2; // Tobin on high ground
  by('sef').x=0; by('sef').y=4; by('wren').x=4; by('wren').y=5;
  const hound=s.units.find(u=>u.kind==='hound'); hound.x=8; hound.y=3;
  setTimeout(()=>{ selected=by('mara'); hover={x:8,y:3}; refresh();
    log('<b>Turn 3.</b> The Bell-Eater marches on the bell.'); },30);
}
function presetBoss(s){
  // Mission 8, turn 6: Cantor at 27/34 after a 7-damage spear hit,
  // counter-bell ring drawn, wisp arrow on the bell (15/24 = 24-6-3).
  s.turn=6; s.bells[0].hp=15;
  const cantor=s.units.find(u=>u.boss); cantor.hp=27;
  const by=id=>s.units.find(u=>u.id===id);
  by('mara').x=6; by('mara').y=4; by('mara').moved=true; by('tobin').x=8; by('tobin').y=2; // Tobin on high ground
  by('sef').x=0; by('sef').y=4; by('wren').x=5; by('wren').y=5; by('tobin').acted=true; // his bolt just landed
  const imp=s.units.find(u=>u.kind==='imp'); imp.x=7; imp.y=2;
  view.floaters=[{x:8,y:4,text:'-7 LANDED',color:'#fca5a5'}];
  setTimeout(()=>{ selected=by('mara'); hover={x:8,y:4}; refresh();
    log('<b>Tobin bolt 7 landed</b> (7+2 high ground, -2 forest). Violet ring: counter-bell stun.'); },30);
}
if(scene==='cover') startMission(7,presetCover);
else if(scene==='defend') startMission(2,presetDefend);
else if(scene==='boss') startMission(8,presetBoss);
else if(scene==='campaign'){ startMission(1); save.unlocked=8; save.renown=135;
  save.stars={1:3,2:3,3:2,4:0}; showMap(); }
else if(scene==='camp'){ startMission(1); save.renown=85; save.upgrades={plate:true}; showCamp(); }
else { startMission(1); showMap(); }
function frame(ts){ view.time=ts; if(state) drawBoard(ctx,state,view); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
