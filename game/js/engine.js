// BELLWARD engine: grid, pathing, line of sight, deterministic forecast,
// enemy intent telegraphs and resolution. No hit dice anywhere: what the
// forecast says is exactly what lands.
import { TERRAIN, WRAITHS } from './units.js';
export const W = 10, H = 8;
export const key = (x,y)=>x+','+y;
export const dist = (a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const inBoard = (x,y)=>x>=0&&y>=0&&x<W&&y<H;
export function terrainAt(state,x,y){ return TERRAIN[state.rows[y][x]] || TERRAIN['.']; }
export function unitAt(state,x,y){ return state.units.find(u=>u.hp>0&&u.x===x&&u.y===y); }
export function bellAt(state,x,y){ return state.bells.find(b=>b.hp>0&&b.x===x&&b.y===y); }
export function coverOf(state,unit,upgrades){
  let c = terrainAt(state,unit.x,unit.y).cover;
  if(state.rows[unit.y][unit.x]==='F' && upgrades && upgrades.cloak) c += 1;
  return c;
}
// Dijkstra move field honouring terrain cost, water, walls and bodies.
export function moveField(state,unit,upgrades){
  const budget = unit.move + (unit.side==='warden'&&upgrades&&upgrades.boots?1:0);
  const best = new Map([[key(unit.x,unit.y),0]]); const prev = new Map();
  const queue = [[0,unit.x,unit.y]];
  while(queue.length){
    queue.sort((a,b)=>a[0]-b[0]); const [cost,x,y] = queue.shift();
    if(cost>best.get(key(x,y))) continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx, ny=y+dy; if(!inBoard(nx,ny)) continue;
      const t = terrainAt(state,nx,ny);
      let step = t.cost;
      if(unit.flies) step = 1;
      if(unit.swift && state.rows[ny][nx]==='F') step = 1;
      if(step>=99) continue;
      if(bellAt(state,nx,ny)) continue;
      const occ = unitAt(state,nx,ny);
      if(occ && occ.side!==unit.side) continue;
      const nc = cost+step;
      if(nc>budget) continue;
      if(nc < (best.get(key(nx,ny)) ?? 1e9)){ best.set(key(nx,ny),nc); prev.set(key(nx,ny),key(x,y)); queue.push([nc,nx,ny]); }
    }
  }
  // Cannot end on an occupied tile.
  for(const k of [...best.keys()]){ const [x,y]=k.split(',').map(Number);
    const occ=unitAt(state,x,y); if(occ&&occ!==unit) best.delete(k); }
  return { tiles:best, prev };
}
export function losClear(state,a,b){
  // Bresenham; only walls block sight.
  let x=a.x,y=a.y; const dx=Math.abs(b.x-x), dy=-Math.abs(b.y-y);
  const sx=x<b.x?1:-1, sy=y<b.y?1:-1; let err=dx+dy;
  while(!(x===b.x&&y===b.y)){
    if(!(x===a.x&&y===a.y) && terrainAt(state,x,y).blocks) return false;
    const e2=2*err;
    if(e2>=dy){err+=dy;x+=sx;} if(e2<=dx){err+=dx;y+=sy;}
  }
  return true;
}
export function inRangeBand(attacker,tx,ty){
  const d=Math.abs(attacker.x-tx)+Math.abs(attacker.y-ty);
  return d>=attacker.range[0]&&d<=attacker.range[1];
}
export function attackTiles(state,unit){
  const out=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(!inRangeBand(unit,x,y)) continue;
    if(unit.ranged && !losClear(state,unit,{x,y})) continue;
    out.push([x,y]);
  }
  return out;
}
// The one forecast function used by UI, AI and resolution alike.
export function forecast(state,attacker,target,upgrades){
  let dmg = attacker.dmg + (attacker.side==='warden'&&upgrades&&upgrades.edge?1:0);
  const notes=[];
  if(attacker.ranged && terrainAt(state,attacker.x,attacker.y).high){ dmg+=2; notes.push('high ground +2'); }
  if(attacker.side==='wraith' && state.units.some(u=>u.hp>0&&u.buffs&&u!==attacker&&dist(u,attacker)<=2)){ dmg+=2; notes.push('Piper +2'); }
  if(target.isBell){ dmg = attacker.bellDmg ?? dmg; return { dmg, kill:dmg>=target.hp, counter:0, notes:['bell has no cover'] }; }
  const cover = coverOf(state,target,upgrades);
  if(cover){ dmg-=cover; notes.push('cover -'+cover); }
  if(target.armor){ dmg-=target.armor; notes.push('armor -'+target.armor); }
  dmg=Math.max(1,dmg);
  let counter=0;
  if(dmg<target.hp && inRangeBand(target,attacker.x,attacker.y) && (!target.ranged||losClear(state,target,attacker))){
    counter=Math.max(1,target.dmg-coverOf(state,attacker,upgrades)-(attacker.armor||0));
  }
  return { dmg, kill:dmg>=target.hp, counter, notes };
}
// Enemy intent: honest telegraph. Bell-Eaters always march on the bell;
// others take the bell when they can reach it, else the nearest warden.
export function computeIntents(state,upgrades){
  const wardens=state.units.filter(u=>u.side==='warden'&&u.hp>0);
  for(const e of state.units.filter(u=>u.side==='wraith'&&u.hp>0)){
    if(e.stun>0){ e.intent={type:'stunned'}; continue; }
    const bell=state.bells.filter(b=>b.hp>0).sort((a,b)=>dist(e,a)-dist(e,b))[0];
    const reachBell = bell && dist(e,bell) <= e.move + e.range[1];
    const drawTarget = state.drawTo && wardens.find(w=>w.id===state.drawTo);
    if(drawTarget && e.kind!=='eater'){
      e.intent={type:'unit',target:drawTarget,dmg:forecast(state,e,drawTarget,upgrades).dmg}; continue;
    }
    if(bell && (e.kind==='eater' || reachBell)){
      e.intent={type:'bell',target:bell,dmg:e.bellDmg}; continue;
    }
    const near=wardens.sort((a,b)=>dist(e,a)-dist(e,b))[0];
    e.intent=near?{type:'unit',target:near,dmg:forecast(state,e,near,upgrades).dmg}:{type:'none'};
  }
}
// One enemy activation: walk toward its telegraphed target, then strike.
export function enemyAct(state,e,upgrades,events){
  if(e.hp<=0) return;
  if(e.stun>0){ e.stun--; events.push({type:'stunskip',unit:e}); return; }
  const intent=e.intent; if(!intent||intent.type==='none') return;
  const target=intent.target;
  const field=moveField(state,e,upgrades);
  let bestTile=[e.x,e.y], bestScore=1e9;
  for(const k of field.tiles.keys()){
    const [x,y]=k.split(',').map(Number);
    const d=Math.abs(x-target.x)+Math.abs(y-target.y);
    const canHit=d>=e.range[0]&&d<=e.range[1];
    const score=(canHit?0:100)+d;
    if(score<bestScore){bestScore=score;bestTile=[x,y];}
  }
  e.x=bestTile[0]; e.y=bestTile[1];
  if(inRangeBand(e,target.x,target.y) && (!e.ranged||losClear(state,e,target))){
    const f=forecast(state,e,target,upgrades);
    target.hp-=f.dmg;
    events.push({type:'hit',from:e,to:target,dmg:f.dmg,bell:!!target.isBell});
  }
  if(e.boss && state.turn%2===0){
    for(const w of state.units.filter(u=>u.side==='warden'&&u.hp>0&&dist(u,e)<=2)){
      w.stun=1; events.push({type:'counterbell',unit:w});
    }
    events.push({type:'toll',unit:e});
  }
}
export function ringRadius(warden,upgrades){
  return (warden.ringRadius||2) + (upgrades&&upgrades.wide?1:0);
}
export function applyRing(state,warden,upgrades,events){
  const bell=state.bells.find(b=>b.hp>0&&dist(b,warden)<=1);
  if(!bell) return false;
  const r=ringRadius(warden,upgrades);
  for(const e of state.units.filter(u=>u.side==='wraith'&&u.hp>0&&dist(u,bell)<=r)){
    if(!e.pushImmune){
      const dx=Math.sign(e.x-bell.x), dy=Math.sign(e.y-bell.y);
      const nx=e.x+(Math.abs(e.x-bell.x)>=Math.abs(e.y-bell.y)?dx:0);
      const ny=e.y+(Math.abs(e.x-bell.x)>=Math.abs(e.y-bell.y)?0:dy);
      if(inBoard(nx,ny)&&terrainAt(state,nx,ny).cost<99&&!unitAt(state,nx,ny)&&!bellAt(state,nx,ny)){ e.x=nx; e.y=ny; }
    }
    e.stun=Math.max(e.stun,1);
    events.push({type:'ringhit',unit:e});
  }
  state.bellRecharge = upgrades&&upgrades.echo?1:2;
  state.drawTo = warden.id;
  events.push({type:'ring',unit:warden,bell,radius:r});
  return true;
}
export function wraithUnit(kind,x,y){
  const d=WRAITHS[kind];
  return { id:kind+'-'+x+'-'+y, kind, side:'wraith', x, y, hp:d.hp, maxHp:d.hp, move:d.move,
    dmg:d.dmg, range:d.range, name:d.name, color:d.color, bellDmg:d.bellDmg, ranged:!!d.ranged,
    flies:!!d.flies, armor:d.armor||0, pushImmune:!!d.pushImmune, buffs:!!d.buffs,
    explodes:!!d.explodes, boss:!!d.boss, stun:0, acted:false, moved:false };
}
