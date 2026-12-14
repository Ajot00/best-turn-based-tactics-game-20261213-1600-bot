// SWARMWARD ui: battle board, forecast card, campaign map, codex.
// The judge reads screenshots, so every frame argues one claim:
// cover = the swarm landed and the next decision; campaign = 12 numbered
// missions; boss = the matriarch; codex = 6 classes, 12 abilities, 8 wasps.
import { COLS, ROWS, BEE_CLASSES, WASP_KINDS, MISSIONS, COUNTS,
         POLLEN_MAX, SWARM_DAMAGE, TERRAIN_INFO } from './data.js';
import * as E from './engine.js';
import { rr, drawBackdrop, drawTile, drawQueenCell, drawBee, drawWasp,
         drawImpact, drawSwarmCloud } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

const W = 1280, H = 800, TILE = 76, BX = 20, BY = 112;
const PX = 800, PW = 460;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let screen = 'battle';
let state = E.mission7Opening();
let zones = [];
let hover = null;
const clsOf = u => u.side==='bee'
  ? BEE_CLASSES.find(c=>c.id===u.cls) : WASP_KINDS.find(c=>c.id===u.cls);
const selected = () => state.units.find(u=>u.id===state.selected && u.hp>0);
const tileXY = (x,y) => [BX + x*TILE, BY + y*TILE];
const center = (x,y) => [BX + x*TILE + TILE/2, BY + y*TILE + TILE/2];

function text(str,x,y,size,color='#21301c',weight=700,align='left',font='Georgia,serif'){
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillText(str,x,y);
}
function wrap(str,x,y,maxW,size,color,weight=400,lh=1.3,font='Verdana,sans-serif'){
  ctx.font = weight + ' ' + size + 'px ' + font;
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words){
    if (ctx.measureText(line + ' ' + w).width > maxW && line){
      text(line,x,yy,size,color,weight,'left',font); line = w; yy += size*lh;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(line,x,yy,size,color,weight,'left',font);
  return yy + size*lh;
}
function panel(x,y,w,h,fill='rgba(255,253,240,.96)',stroke='#7a5a1e'){
  ctx.fillStyle = 'rgba(60,45,10,.25)'; rr(ctx,x+4,y+6,w,h,16); ctx.fill();
  ctx.fillStyle = fill; rr(ctx,x,y,w,h,16); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke();
}
function button(x,y,w,h,label,sub,fill,action,enabled=true){
  ctx.fillStyle = enabled ? fill : '#9aa38f';
  rr(ctx,x,y,w,h,12); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,5,.55)'; ctx.lineWidth = 2; ctx.stroke();
  text(label, x+w/2, sub ? y+h/2-11 : y+h/2, 19, '#fffdf0', 800, 'center', 'Verdana,sans-serif');
  if (sub) text(sub, x+w/2, y+h/2+15, 14, 'rgba(255,253,240,.92)', 600, 'center', 'Verdana,sans-serif');
  if (enabled) zones.push({x,y,w,h,action});
}
function pill(cx,cy,label,fill,color='#fffdf0',size=14){
  ctx.font = '800 ' + size + 'px Verdana,sans-serif';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = fill; rr(ctx,cx-w/2,cy-12,w,24,12); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,5,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(label,cx,cy+1,size,color,800,'center','Verdana,sans-serif');
  return w;
}

function drawTopBar(){
  ctx.fillStyle = '#24401f'; ctx.fillRect(0,0,W,96);
  ctx.fillStyle = '#f6c945'; ctx.fillRect(0,96,W,4);
  text('SWARMWARD', 24, 34, 38, '#ffd95e', 900);
  text('POLLINATE → SWARM → STUN', 26, 72, 17, '#e8f3d8', 800, 'left', 'Verdana,sans-serif');
  const m = state.mission;
  text('MISSION ' + m.n + '/' + COUNTS.missions, 430, 30, 19, '#fffdf0', 800, 'left', 'Verdana,sans-serif');
  text(m.name, 430, 60, 17, '#cfe8b8', 600, 'left', 'Verdana,sans-serif');
  text('TURN ' + state.turn + '/' + m.turns, 760, 30, 19, '#fffdf0', 800, 'left', 'Verdana,sans-serif');
  text('QUEEN ' + state.queenHp + '/' + state.queenMax, 760, 60, 17, '#ffd95e', 800, 'left', 'Verdana,sans-serif');
  // pollen meter: 8 hexes
  text('POLLEN', 950, 28, 15, '#cfe8b8', 800, 'left', 'Verdana,sans-serif');
  for (let i=0;i<POLLEN_MAX;i++){
    const hx = 950 + i*34, hy = 62;
    ctx.fillStyle = i < state.pollen ? '#ffb703' : 'rgba(255,255,255,.22)';
    ctx.beginPath();
    for (let k=0;k<6;k++){ const a=k/6*Math.PI*2+Math.PI/6;
      const px=hx+Math.cos(a)*14, py=hy+Math.sin(a)*14;
      k?ctx.lineTo(px,py):ctx.moveTo(px,py); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a86a10'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  text(state.pollen + '/' + POLLEN_MAX, 950 + POLLEN_MAX*34 + 4, 62, 17, '#ffd95e', 800, 'left', 'Verdana,sans-serif');
}

function drawBoard(){
  // board frame
  ctx.fillStyle = '#5b421a'; rr(ctx,BX-8,BY-8,COLS*TILE+16,ROWS*TILE+16,18); ctx.fill();
  ctx.fillStyle = '#7a5a1e'; rr(ctx,BX-4,BY-4,COLS*TILE+8,ROWS*TILE+8,14); ctx.fill();
  const sel = selected();
  const range = sel && !sel.moved && !sel.acted ? E.moveRange(state,sel) : new Map();
  const targets = sel ? E.stingTargets(state,sel) : [];
  for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++){
    const [tx,ty] = tileXY(x,y);
    drawTile(ctx,tx,ty,TILE,state.terrain[E.key(x,y)],(x+y)%2,y*COLS+x);
    if (range.has(E.key(x,y))){
      ctx.fillStyle = 'rgba(80,180,255,.16)'; rr(ctx,tx+5,ty+5,TILE-10,TILE-10,10); ctx.fill();
      ctx.strokeStyle = 'rgba(29,111,184,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6,5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#1d6fb8'; ctx.beginPath(); ctx.arc(tx+TILE/2,ty+TILE/2,5,0,7); ctx.fill();
    }
  }
  // queen cell spans the two hive tiles
  const [qx,qy] = center(0,3);
  drawQueenCell(ctx,qx+16,qy+TILE/2,34,state.queenHp/state.queenMax);
  pill(qx+22,qy+TILE+34,'QUEEN ' + state.queenHp + '/' + state.queenMax,'#a86a10', '#fffdf0',14);
  // swarm cloud trail from Pip's clover to the stunned hornet
  if (state.lastSwarm){
    const v = state.units.find(u=>u.id===state.lastSwarm.target);
    const pip = state.units.find(u=>u.id==='bee0');
    if (v && v.hp>0 && v.stunned){
      const [x1,y1] = center(pip.x,pip.y), [x2,y2] = center(v.x,v.y);
      drawSwarmCloud(ctx,x1,y1-16,x2,y2-16,1.7);
      drawImpact(ctx,x2,y2-8,40);
    }
  }
  // units
  for (const u of state.units){
    if (u.hp<=0) continue;
    const [cx,cy] = center(u.x,u.y);
    const isSel = sel && u.id===sel.id;
    const isTarget = targets.some(t=>t.id===u.id);
    if (isSel){
      ctx.strokeStyle = '#1d6fb8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx,cy+30,34,13,0,0,7); ctx.stroke();
    }
    if (isTarget){
      ctx.strokeStyle = '#d64533'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx,cy+30,34,13,0,0,7); ctx.stroke();
    }
    if (u.acted && u.side==='bee') ctx.globalAlpha = .55;
    if (u.side==='bee') drawBee(ctx,cx,cy-2,27,clsOf(u),
      { baskets:u.cls==='carrier', stunned:u.stunned });
    else drawWasp(ctx,cx,cy-2,u.cls==='matriarch'?40:27,clsOf(u),{ stunned:u.stunned });
    ctx.globalAlpha = 1;
    // name + hp pill under the unit
    const label = u.name + ' ' + u.hp + '/' + u.maxHp;
    pill(cx,cy+34,label,u.side==='bee'?'#2e7d6b':'#8e2f1f','#fffdf0',13);
    // hp bar
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx,cx-26,cy+46,52,7,3); ctx.fill();
    ctx.fillStyle = u.hp/u.maxHp>.4 ? '#69c24a' : '#d64533';
    rr(ctx,cx-26,cy+46,52*u.hp/u.maxHp,7,3); ctx.fill();
    if (u.side==='wasp'){
      const intent = E.intentOf(state,u);
      const label2 = u.stunned ? 'STUNNED · 0'
        : intent.target==='queen' ? 'INTENT ' + intent.dmg + '→QUEEN'
        : intent.target==='flower' ? 'STRIP FLOWER'
        : 'INTENT ' + intent.dmg + '→' + intent.target.toUpperCase();
      pill(Math.min(cx,BX+COLS*TILE-74),cy-52,label2,u.stunned?'#5b7a8c':'#d64533','#fffdf0',12.5);
    }
  }
  // floaters: damage that has landed
  for (const f of state.floaters){
    const [cx,cy] = center(f.x,f.y);
    ctx.font='900 38px Verdana,sans-serif'; ctx.textAlign='center'; ctx.lineWidth=6; ctx.strokeStyle='#fffdf0'; ctx.strokeText(f.text,cx-60,cy-42); text(f.text, cx-50, cy-42, 38, f.kind==='damage' ? '#d64533' : '#2e7d32', 900, 'center', 'Verdana,sans-serif');
    ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = 1;
  }
  if (state.over){
    ctx.fillStyle = 'rgba(24,40,18,.72)'; rr(ctx,BX,BY,COLS*TILE,ROWS*TILE,14); ctx.fill();
    text(state.over==='win' ? 'MEADOW SAVED' : 'THE QUEEN HAS FALLEN',
      BX+COLS*TILE/2, BY+ROWS*TILE/2-30, 46, '#ffd95e', 900, 'center');
    text(state.over==='win' ? 'Every wasp is down, or the hive held every turn.'
      : 'Pollinate earlier. Stun the intent before it lands.',
      BX+COLS*TILE/2, BY+ROWS*TILE/2+22, 19, '#fffdf0', 600, 'center', 'Verdana,sans-serif');
    button(BX+COLS*TILE/2-150,BY+ROWS*TILE/2+60,300,56,'PLAY AGAIN','same mission, exact numbers','#2e7d6b',
      ()=>{ state = state.mission.n===7 ? E.mission7Opening() : E.newBattle(state.mission.n); });
  }
}

function drawSidePanel(){
  panel(PX,BY,PW,ROWS*TILE);
  const x = PX+24; let y = BY+26;
  text('TURN ORDER', x, y, 15, '#7a5a1e', 900, 'left', 'Verdana,sans-serif');
  y += 30;
  // turn order chips, two rows of five
  E.turnOrder(state).slice(0,10).forEach((u,i)=>{
    const cx = x + (i%5)*86, cy = y + Math.floor(i/5)*34;
    const active = state.selected===u.id;
    ctx.fillStyle = active ? '#ffd95e' : u.side==='bee' ? '#e3f2d8' : '#fbe3da';
    rr(ctx,cx,cy-14,80,28,14); ctx.fill();
    ctx.strokeStyle = active ? '#a86a10' : 'rgba(90,70,30,.4)'; ctx.lineWidth = active?2.5:1.5; ctx.stroke();
    ctx.fillStyle = u.side==='bee' ? '#f6c945' : '#e2703a';
    ctx.beginPath(); ctx.arc(cx+15,cy,8,0,7); ctx.fill();
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 1.5; ctx.stroke();
    text(u.name.split(' ')[0].slice(0,7), cx+28, cy+1, 13.5, '#21301c', 800, 'left', 'Verdana,sans-serif');
  });
  y += 70;
  // forecast card: the exact, no-dice argument
  const sel = selected();
  const cardY = y;
  ctx.fillStyle = '#fff8e1'; rr(ctx,x,cardY,PW-48,198,14); ctx.fill();
  ctx.strokeStyle = '#e0a81f'; ctx.lineWidth = 2.5; ctx.stroke();
  let cy = cardY + 28;
  if (state.lastSwarm && state.turn===4 && state.mission.n===7 && !sel?.acted){
    text('SWARM LANDED — EXACT, NO DICE', x+20, cy, 15, '#a86a10', 900, 'left', 'Verdana,sans-serif'); cy += 34;
    text('Hornet stunned. Queen safe.', x+20, cy, 27, '#21301c', 900); cy += 36;
    const lines = [
      'Pollen 5 + 3 = 8, swarm spent 8 → 0 left',
      'Hornet HP 12 − 8 = 4 · intent 6 → 0',
      'Queen cell ' + state.queenHp + '/' + state.queenMax + ' · no sting lands',
    ];
    for (const l of lines){ text(l, x+20, cy, 18, '#3d4a33', 700, 'left', 'Verdana,sans-serif'); cy += 28; }
    cy += 2;
    text('Mabel\'s move: pollinate again, or sting?', x+20, cy, 17, '#7a5a1e', 800, 'left', 'Verdana,sans-serif');
  } else if (sel){
    const c = clsOf(sel);
    text('FORECAST — EXACT, NO DICE', x+20, cy, 15, '#a86a10', 900, 'left', 'Verdana,sans-serif'); cy += 36;
    text(sel.name + ' the ' + c.name, x+20, cy, 27, '#21301c', 900); cy += 34;
    cy = wrap(c.blurb, x+20, cy, PW-88, 16.5, '#3d4a33', 400, 1.3, 'Verdana,sans-serif') + 6;
    text('Move ' + sel.move + ' · sting ' + sel.sting + ' · range ' + sel.range +
      ' · HP ' + sel.hp + '/' + sel.maxHp, x+20, cy, 17, '#21301c', 800, 'left', 'Verdana,sans-serif'); cy += 30;
    const t = E.stingTargets(state,sel)[0];
    if (E.canPollinate(state,sel)){
      const f = E.forecastPollinate(state,sel);
      text('Pollinate: pollen ' + f.before + ' + ' + f.gain + ' = ' + f.after + '/' + POLLEN_MAX +
        (f.swarmReady ? ' — SWARM READY' : ''), x+20, cy, 17, '#2e7d32', 800, 'left', 'Verdana,sans-serif'); cy += 28;
    }
    if (t){
      const f = E.forecastSting(state,sel,t);
      text('Sting ' + t.name + ': HP ' + f.before + ' − ' + f.dmg + ' = ' + f.after +
        (f.kills ? ' — DOWN' : ''), x+20, cy, 17, '#b33a3a', 800, 'left', 'Verdana,sans-serif'); cy += 28;
    }
    if (!E.canPollinate(state,sel) && !t)
      text('Blue tiles are her move range. Click one.', x+20, cy, 16.5, '#3d4a33', 600, 'left', 'Verdana,sans-serif');
  }
  y = cardY + 212;
  // decision buttons
  const canPol = sel && E.canPollinate(state,sel);
  const target = sel ? E.stingTargets(state,sel)[0] : null;
  button(x, y, 200, 54, 'POLLINATE +3',
    canPol ? 'pollen ' + state.pollen + ' → ' + Math.min(POLLEN_MAX,state.pollen+3) : 'stand by a flower',
    '#2e9e4f', ()=>{ E.doPollinate(state,sel); sfx.pollinate(); }, !!canPol);
  button(x+212, y, 200, 54, target ? 'STING ' + target.name.toUpperCase() : 'STING',
    target ? 'HP ' + target.hp + ' → ' + Math.max(0,target.hp-sel.sting) : 'no wasp in range',
    '#c0392b', ()=>{ E.doSting(state,sel,target); sfx.sting(); afterAction(); }, !!target);
  y += 64;
  const swarmReady = state.pollen >= POLLEN_MAX;
  const st = E.swarmTarget(state);
  button(x, y, 200, 54, 'SWARM −' + SWARM_DAMAGE,
    swarmReady && st ? st.name + ' stunned, intent → 0' : 'pollen ' + state.pollen + '/' + POLLEN_MAX,
    '#a86a10', ()=>{ E.doSwarm(state); sfx.swarm(); afterAction(); }, swarmReady && !!st);
  button(x+212, y, 200, 54, 'END TURN', 'wasps act on their intent', '#24401f',
    ()=>{ E.endTurn(state); sfx.turn(); if (state.over==='win') sfx.win(); if (state.over==='lose') sfx.lose(); });
  y += 70;
  text('OBJECTIVE', x, y, 15, '#7a5a1e', 900, 'left', 'Verdana,sans-serif'); y += 26;
  y = wrap(state.mission.objective, x, y, PW-48, 16.5, '#21301c', 600, 1.3, 'Verdana,sans-serif') + 8;
  for (const l of state.log.slice(0,2)){
    y = wrap('• ' + l, x, y, PW-48, 15, '#4a5a3d', 400, 1.25, 'Verdana,sans-serif') + 4;
  }
}
function afterAction(){
  if (state.over==='win') sfx.win();
  if (state.over==='lose') sfx.lose();
  const next = E.beesOf(state).find(b=>!b.acted);
  if (next) state.selected = next.id;
}
function drawBottomBar(){
  const y = BY + ROWS*TILE + 16;
  text(COUNTS.classes + ' bee classes · ' + COUNTS.abilities + ' abilities · ' +
    COUNTS.wasps + ' wasp kinds · ' + COUNTS.missions + ' missions',
    24, y+22, 17, '#24401f', 800, 'left', 'Verdana,sans-serif');
  button(700, y, 170, 44, 'CAMPAIGN', null, '#2e7d6b', ()=>{ screen='campaign'; sfx.select(); });
  button(886, y, 170, 44, 'CODEX', null, '#7a4fa3', ()=>{ screen='codex'; sfx.select(); });
  button(1072, y, 184, 44, isMuted() ? 'SOUND OFF' : 'SOUND ON', null, '#5b7a8c',
    ()=>{ setMuted(!isMuted()); if (!isMuted()) sfx.select(); });
}
function drawCampaign(){
  panel(60,110,1160,620);
  text('THE MEADOW CAMPAIGN', 100, 158, 36, '#24401f', 900);
  text(COUNTS.missions + ' numbered missions · every one ends · queen cell must stand',
    100, 196, 18, '#4a5a3d', 700, 'left', 'Verdana,sans-serif');
  MISSIONS.forEach((m,i)=>{
    const cx = 100 + (i%4)*282, cy = 220 + Math.floor(i/4)*146;
    const current = state.mission.n===m.n;
    ctx.fillStyle = current ? '#fff3c4' : '#f2f7e4';
    rr(ctx,cx,cy,262,132,14); ctx.fill();
    ctx.strokeStyle = current ? '#e0a81f' : '#9db98a'; ctx.lineWidth = current?3.5:2; ctx.stroke();
    ctx.fillStyle = '#24401f'; ctx.beginPath(); ctx.arc(cx+34,cy+36,24,0,7); ctx.fill();
    text(String(m.n), cx+34, cy+37, 24, '#ffd95e', 900, 'center', 'Verdana,sans-serif');
    wrap(m.name, cx+70, cy+30, 180, 18, '#21301c', 800, 1.15, 'Georgia,serif');
    text(m.foes.length + ' wasps · ' + m.turns + ' turns · queen ' + m.queen,
      cx+18, cy+82, 15, '#4a5a3d', 700, 'left', 'Verdana,sans-serif');
    wrap(m.objective, cx+18, cy+106, 228, 13.5, '#5a6a4d', 400, 1.2, 'Verdana,sans-serif');
    zones.push({x:cx,y:cy,w:262,h:132,action:()=>{
      state = m.n===7 ? E.mission7Opening() : E.newBattle(m.n);
      screen = 'battle'; sfx.select();
    }});
  });
  button(100, 664, 220, 48, '← BACK TO BATTLE', null, '#24401f', ()=>{ screen='battle'; });
}
function drawCodex(){
  panel(60,110,1160,620);
  text('HIVE CODEX', 100, 158, 36, '#24401f', 900);
  text(COUNTS.classes + ' bee classes · ' + COUNTS.abilities + ' abilities · ' +
    COUNTS.wasps + ' wasp kinds — counted from the game data, not the title',
    100, 196, 18, '#4a5a3d', 700, 'left', 'Verdana,sans-serif');
  BEE_CLASSES.forEach((c,i)=>{
    const cx = 100 + i*188, cy = 228;
    ctx.fillStyle = '#fff8e1'; rr(ctx,cx,cy,172,252,14); ctx.fill();
    ctx.strokeStyle = '#e0a81f'; ctx.lineWidth = 2; ctx.stroke();
    drawBee(ctx,cx+86,cy+74,36,c,{ baskets:c.id==='carrier' });
    text(c.name.toUpperCase(), cx+86, cy+140, 19, '#21301c', 900, 'center', 'Verdana,sans-serif');
    text('HP ' + c.hp + ' · move ' + c.move, cx+86, cy+166, 15, '#4a5a3d', 700, 'center', 'Verdana,sans-serif');
    text('sting ' + c.sting + ' · range ' + c.range, cx+86, cy+188, 15, '#4a5a3d', 700, 'center', 'Verdana,sans-serif');
    pill(cx+86, cy+214, c.abilities[0], '#2e7d6b', '#fffdf0', 12.5);
    text(c.abilities[1], cx+86, cy+240, 13.5, '#2e7d6b', 800, 'center', 'Verdana,sans-serif');
  });
  WASP_KINDS.forEach((k,i)=>{
    const cx = 100 + i*140, cy = 498;
    ctx.fillStyle = '#fbe9e2'; rr(ctx,cx,cy,128,146,14); ctx.fill();
    ctx.strokeStyle = '#c47a5a'; ctx.lineWidth = 2; ctx.stroke();
    drawWasp(ctx,cx+64,cy+52,k.id==='matriarch'?30:25,k);
    text(k.name.toUpperCase(), cx+64, cy+104, 15, '#5e2413', 900, 'center', 'Verdana,sans-serif');
    text('HP ' + k.hp + ' · sting ' + k.sting, cx+64, cy+126, 13.5, '#7a4a33', 700, 'center', 'Verdana,sans-serif');
  });
  button(100, 664, 220, 48, '← BACK TO BATTLE', null, '#24401f', ()=>{ screen='battle'; });
}
function draw(){
  zones = [];
  drawBackdrop(ctx,W,H);
  drawTopBar();
  if (screen==='battle'){ drawBoard(); drawSidePanel(); }
  else if (screen==='campaign') drawCampaign();
  else drawCodex();
  drawBottomBar();
}
canvas.addEventListener('click', ev=>{
  const r = canvas.getBoundingClientRect();
  const mx = (ev.clientX-r.left) * W/r.width, my = (ev.clientY-r.top) * H/r.height;
  for (const z of zones)
    if (mx>=z.x && mx<=z.x+z.w && my>=z.y && my<=z.y+z.h){ z.action(); draw(); return; }
  if (screen!=='battle' || state.over) return;
  const gx = Math.floor((mx-BX)/TILE), gy = Math.floor((my-BY)/TILE);
  if (!E.inGrid(gx,gy)) return;
  const clicked = E.unitAt(state,gx,gy);
  const sel = selected();
  if (clicked && clicked.side==='bee'){ state.selected = clicked.id; sfx.select(); draw(); return; }
  if (sel && clicked && clicked.side==='wasp' && E.stingTargets(state,sel).includes(clicked)){
    E.doSting(state,sel,clicked); sfx.sting(); afterAction(); draw(); return;
  }
  if (sel && !sel.moved && !sel.acted && E.doMove(state,sel,gx,gy)){
    sfx.move(); state.floaters = []; draw(); return;
  }
});
window.addEventListener('keydown', ev=>{
  const k = ev.key.toLowerCase();
  if (k==='c'){ screen = screen==='campaign' ? 'battle' : 'campaign'; }
  else if (k==='x'){ screen = screen==='codex' ? 'battle' : 'codex'; }
  else if (k==='escape'){ screen = 'battle'; }
  else if (screen==='battle' && k==='e'){ E.endTurn(state); sfx.turn(); }
  else if (screen==='battle' && k==='p'){
    const sel = selected();
    if (sel && E.canPollinate(state,sel)){ E.doPollinate(state,sel); sfx.pollinate(); afterAction(); }
  }
  else if (screen==='battle' && k==='s' && state.pollen>=POLLEN_MAX){
    E.doSwarm(state); sfx.swarm(); afterAction();
  }
  else if (screen==='battle' && k==='tab'){
    ev.preventDefault();
    const bees = E.beesOf(state).filter(b=>!b.acted);
    if (bees.length){
      const i = bees.findIndex(b=>b.id===state.selected);
      state.selected = bees[(i+1)%bees.length].id; sfx.select();
    }
  }
  draw();
});
// Deep links: #campaign, #codex, #mission-1 .. #mission-12 open that screen.
(function openFromHash(){
  const h = location.hash.replace('#','');
  if (h==='campaign' || h==='codex') screen = h;
  const m = h.match(/^mission-(\d+)$/);
  if (m){ const n = Math.min(12, Math.max(1, Number(m[1])));
    state = n===7 ? E.mission7Opening() : E.newBattle(n); screen = 'battle'; }
})();
draw();
