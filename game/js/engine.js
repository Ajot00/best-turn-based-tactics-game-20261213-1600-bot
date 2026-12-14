// SWARMWARD engine: grid, movement ranges, exact forecast, enemy intent,
// enemy phase AI, win/lose. No dice anywhere: every number is exact and
// the forecast card always matches what the engine then does.
import { COLS, ROWS, BEE_CLASSES, WASP_KINDS, MISSIONS, BEE_NAMES,
         POLLEN_MAX, SWARM_DAMAGE, POLLINATE_GAIN } from './data.js';

let seed = 20261214;
export function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
export function reseed(n) { seed = n >>> 0; }
export const key = (x,y) => x + ',' + y;
export const manhattan = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y);
export const inGrid = (x,y) => x>=0 && y>=0 && x<COLS && y<ROWS;

const LAYOUTS = [
  ['..........','..c....f..','.s..pp..s.','h..cpp..c.','h.c....s..','..s..f....','.f....c.s.','..........'],
  ['..........','.f..s...c.','....pp....','h.c.pp..s.','h....f....','..s....c..','.c..s...f.','..........'],
  ['....s.....','..c...f...','.s..pp..c.','h...pp....','h.f....s..','....c.....','..s...f.s.','..........'],
];
export function terrainFor(missionN) {
  const rows = LAYOUTS[(missionN-1) % LAYOUTS.length];
  const map = {};
  rows.forEach((row,y)=>{ [...row].forEach((ch,x)=>{
    map[key(x,y)] = ch==='c'?'clover':ch==='f'?'flower':ch==='s'?'stone':
                    ch==='p'?'pond':ch==='h'?'hive':'grass';
  });});
  return map;
}
const BEE_STARTS = [[2,3],[3,4],[2,5],[1,2],[3,2],[1,5]];
const FOE_STARTS = [[8,3],[9,1],[7,5],[9,6],[7,0],[6,1],[7,6],[8,0]];

export function newBattle(missionN) {
  const mission = MISSIONS[missionN-1];
  const bees = BEE_CLASSES.slice(0,5).map((c,i)=>({
    side:'bee', cls:c.id, name:BEE_NAMES[i], x:BEE_STARTS[i][0], y:BEE_STARTS[i][1],
    hp:c.hp, maxHp:c.hp, move:c.move, range:c.range, sting:c.sting,
    acted:false, moved:false, stunned:false, id:'bee'+i,
  }));
  const foes = mission.foes.map((kind,i)=>{
    const k = WASP_KINDS.find(w=>w.id===kind);
    return { side:'wasp', cls:kind, name:k.name, x:FOE_STARTS[i][0], y:FOE_STARTS[i][1],
      hp:k.hp, maxHp:k.hp, move:k.move, range:k.range, sting:k.sting,
      acted:false, moved:false, stunned:false, id:'wasp'+i };
  });
  return {
    mission, turn:1, phase:'player', pollen:0, queenHp:mission.queen,
    queenMax:mission.queen, terrain:terrainFor(missionN),
    units:[...bees,...foes], selected:'bee0', log:[], over:null,
    lastSwarm:null, floaters:[],
  };
}

// Mission 7 opens mid-battle, turn 4: the swarm has just landed.
// This is the real, playable starting state of that mission.
export function mission7Opening() {
  const s = newBattle(7);
  s.turn = 4; s.pollen = 0; s.queenHp = 20;
  const put = (id,x,y,hp)=>{ const u=s.units.find(u=>u.id===id); u.x=x; u.y=y; if(hp!=null)u.hp=hp; return u; };
  put('bee0',3,3);                 // Pip the scout, on the clover he pollinated
  put('bee1',4,4);                 // Bramble the lancer
  put('bee2',5,5);                 // Mabel the carrier, beside a sunflower
  put('bee3',2,4);                 // Juno the guard, by the queen cell
  put('bee4',5,1);                 // Wren the singer
  const hornet = put('wasp0',6,3,4); hornet.stunned = true;   // 12 - 8 swarm = 4
  put('wasp1',8,2,8);              // darter, full
  put('wasp2',7,6,10);             // spitter, full
  put('wasp3',9,4,16);             // mauler, full
  put('wasp4',6,5,9);              // thief, beside Mabel's sunflower
  s.selected = 'bee2';
  s.lastSwarm = { target:'wasp0', damage:SWARM_DAMAGE, from:12, to:4, intentFrom:6, intentTo:0 };
  s.floaters = [{ x:6, y:3, text:'-8', kind:'damage' }];
  s.log = [
    'Pip pollinated the clover: pollen 5 + 3 = 8 of 8.',
    'SWARM: hornet 12 -> 4 HP, stunned. Intent 6 -> 0.',
    'Queen cell safe at 20 of 24. Pollen spent: 0 of 8.',
  ];
  return s;
}

export const unitAt = (s,x,y) => s.units.find(u=>u.hp>0 && u.x===x && u.y===y);
export const beesOf = s => s.units.filter(u=>u.side==='bee' && u.hp>0);
export const foesOf = s => s.units.filter(u=>u.side==='wasp' && u.hp>0);
export function tileCost(s,u,x,y) {
  const t = s.terrain[key(x,y)];
  if (t==='stone' || t==='hive') return Infinity;
  if (t==='pond') return u.side==='bee' ? 2 : Infinity;
  return 1;
}
export function moveRange(s,u) {
  const dist = new Map([[key(u.x,u.y),0]]), prev = new Map();
  const queue = [[u.x,u.y,0]];
  while (queue.length) {
    queue.sort((a,b)=>a[2]-b[2]);
    const [x,y,d] = queue.shift();
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx=x+dx, ny=y+dy;
      if (!inGrid(nx,ny)) continue;
      const occ = unitAt(s,nx,ny);
      if (occ && occ.id!==u.id) continue;
      const c = tileCost(s,u,nx,ny);
      if (!isFinite(c)) continue;
      const nd = d + c;
      if (nd > u.move) continue;
      if (dist.has(key(nx,ny)) && dist.get(key(nx,ny)) <= nd) continue;
      dist.set(key(nx,ny), nd); prev.set(key(nx,ny), key(x,y));
      queue.push([nx,ny,nd]);
    }
  }
  dist.delete(key(u.x,u.y));
  return dist;
}
export function canPollinate(s,u) {
  if (u.side!=='bee' || u.acted) return false;
  for (const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
    const t = s.terrain[key(u.x+dx,u.y+dy)];
    if (t==='clover' || t==='flower') return true;
  }
  return false;
}
export function stingTargets(s,u) {
  if (u.acted) return [];
  return s.units.filter(v=>v.hp>0 && v.side!==u.side && manhattan(u,v)<=u.range);
}
// Enemy intent: exactly what the wasp will do in the enemy phase.
export function intentOf(s,w) {
  if (w.hp<=0) return { dmg:0, target:'none' };
  if (w.stunned) return { dmg:0, target:'stunned' };
  if (w.cls==='hornet' || w.cls==='matriarch') return { dmg:w.sting, target:'queen' };
  if (w.cls==='thief') return { dmg:0, target:'flower' };
  const near = beesOf(s).sort((a,b)=>manhattan(w,a)-manhattan(w,b))[0];
  return { dmg:w.sting, target: near ? near.name : 'queen' };
}
export function forecastPollinate(s,u) {
  const after = Math.min(POLLEN_MAX, s.pollen + POLLINATE_GAIN);
  return { gain:POLLINATE_GAIN, before:s.pollen, after, swarmReady: after>=POLLEN_MAX };
}
export function forecastSting(s,u,v) {
  return { dmg:u.sting, before:v.hp, after:Math.max(0,v.hp-u.sting), kills:v.hp-u.sting<=0 };
}
export function swarmTarget(s) {
  const foes = foesOf(s).filter(w=>!w.stunned);
  if (!foes.length) return null;
  return foes.sort((a,b)=> (intentOf(s,b).dmg - intentOf(s,a).dmg) || (a.hp-b.hp))[0];
}
export function doPollinate(s,u) {
  const f = forecastPollinate(s,u);
  s.pollen = f.after; u.acted = true;
  s.log.unshift(u.name+' pollinates: pollen '+f.before+' + '+f.gain+' = '+f.after+' of '+POLLEN_MAX+'.');
  s.floaters = [{x:u.x,y:u.y,text:'+'+f.gain+' pollen',kind:'pollen'}];
  return f;
}
export function doSting(s,u,v) {
  const f = forecastSting(s,u,v);
  v.hp = f.after; u.acted = true;
  s.log.unshift(u.name+' stings '+v.name+': '+f.before+' -> '+f.after+' HP'+(f.kills?', down.':'.'));
  s.floaters = [{x:v.x,y:v.y,text:'-'+f.dmg,kind:'damage'}];
  checkOver(s);
  return f;
}
export function doSwarm(s) {
  if (s.pollen < POLLEN_MAX) return null;
  const v = swarmTarget(s);
  if (!v) return null;
  const before = v.hp, intent = intentOf(s,v).dmg;
  v.hp = Math.max(0, v.hp - SWARM_DAMAGE);
  v.stunned = v.hp > 0;
  s.pollen = 0;
  s.lastSwarm = { target:v.id, damage:SWARM_DAMAGE, from:before, to:v.hp, intentFrom:intent, intentTo:0 };
  s.log.unshift('SWARM: '+v.name+' '+before+' -> '+v.hp+' HP, stunned. Intent '+intent+' -> 0.');
  s.floaters = [{x:v.x,y:v.y,text:'-'+SWARM_DAMAGE,kind:'damage'}];
  checkOver(s);
  return s.lastSwarm;
}
export function doMove(s,u,x,y) {
  const range = moveRange(s,u);
  if (!range.has(key(x,y))) return false;
  u.x = x; u.y = y; u.moved = true;
  return true;
}
function stepToward(s,w,tx,ty) {
  const range = moveRange(s,w);
  let best = null, bestScore = manhattan(w,{x:tx,y:ty});
  for (const k of range.keys()) {
    const [x,y] = k.split(',').map(Number);
    const score = manhattan({x,y},{x:tx,y:ty});
    if (score < bestScore) { bestScore = score; best = {x,y}; }
  }
  if (best) { w.x = best.x; w.y = best.y; }
}
export function enemyPhase(s) {
  const events = [];
  for (const w of foesOf(s)) {
    if (w.stunned) { w.stunned = false; events.push(w.name+' is stunned and skips.'); continue; }
    const intent = intentOf(s,w);
    if (intent.target==='queen') {
      stepToward(s,w,1,3);
      if (manhattan(w,{x:1,y:3}) <= w.range+1) {
        s.queenHp = Math.max(0, s.queenHp - w.sting);
        events.push(w.name+' stings the queen cell for '+w.sting+'.');
        s.floaters = [{x:1,y:3,text:'-'+w.sting,kind:'damage'}];
      }
    } else if (intent.target==='flower') {
      let flower = null;
      for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++)
        if (['clover','flower'].includes(s.terrain[key(x,y)]))
          if (!flower || manhattan(w,{x,y}) < manhattan(w,flower)) flower = {x,y};
      if (flower) {
        stepToward(s,w,flower.x,flower.y);
        if (manhattan(w,flower) <= 1) {
          s.terrain[key(flower.x,flower.y)] = 'grass';
          events.push(w.name+' strips a flower. One less pollen source.');
        }
      }
    } else {
      const near = beesOf(s).sort((a,b)=>manhattan(w,a)-manhattan(w,b))[0];
      if (!near) continue;
      if (manhattan(w,near) > w.range) stepToward(s,w,near.x,near.y);
      if (manhattan(w,near) <= w.range) {
        near.hp = Math.max(0, near.hp - w.sting);
        events.push(w.name+' stings '+near.name+' for '+w.sting+'.');
        s.floaters = [{x:near.x,y:near.y,text:'-'+w.sting,kind:'damage'}];
      }
    }
    if (checkOver(s)) break;
  }
  s.log = [...events.reverse(), ...s.log].slice(0,6);
  return events;
}
export function endTurn(s) {
  enemyPhase(s);
  if (s.over) return s.over;
  s.turn += 1;
  for (const u of s.units) { u.acted = false; u.moved = false; }
  s.selected = beesOf(s)[0]?.id || null;
  if (s.turn > s.mission.turns) {
    s.over = s.queenHp > 0 ? 'win' : 'lose';
    s.log.unshift(s.over==='win' ? 'The hive holds. Meadow saved.' : 'The queen cell has fallen.');
  }
  return s.over;
}
export function checkOver(s) {
  if (s.over) return s.over;
  if (s.queenHp <= 0 || beesOf(s).length===0) {
    s.over = 'lose'; s.log.unshift('The queen cell has fallen.');
  } else if (foesOf(s).length===0) {
    s.over = 'win'; s.log.unshift('Every wasp is down. Meadow saved.');
  }
  return s.over;
}
export function turnOrder(s) {
  return [...beesOf(s), ...foesOf(s)]
    .sort((a,b)=> (b.move - a.move) || a.name.localeCompare(b.name));
}
