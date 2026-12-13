// BELLWARD render: 2.5D oblique-extrude board on Canvas2D. Square grid,
// every tile a slab with a lit top face, a front face and a right face;
// depth comes from terrain (wall tallest, water sunken). The board owns
// the frame: labels only on the active unit and its targets, HP as pips,
// only the relevant enemy intents get full arrows (the rest a chevron).
import { W,H,dist } from './engine.js';
export const PX=90, PY=82, OX=18, OY=30, BOARD_W=936, BOARD_H=722;
const DEPTH={ '.':7,'F':9,'H':22,'W':0,'#':34,'R':10,'G':7,'S':7 };
const TOP={ '.':['#1e3d4f','#244a5e'],'F':'#14402a','H':'#7c5a2e','W':'#0e4a63',
  '#':'#4b5d73','R':'#2c4256','G':'#244a5e','S':'#244a5e' };
const FRONT={ '.':'#122635','F':'#0b2a1a','H':'#5f431f','W':'#0a3549',
  '#':'#2b3a4d','R':'#1a2a3a','G':'#122635','S':'#122635' };
const RIGHT={ '.':'#0c1c29','F':'#071f12','H':'#473216','W':'#07293a',
  '#':'#1c2838','R':'#121f2c','G':'#0c1c29','S':'#0c1c29' };
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function hash(x,y){let n=(x*374761393+y*668265263)^0x5bf03635;n=(n^(n>>13))*1274126177;return ((n^(n>>16))>>>0)/4294967295;}
// Tile geometry: base rect plus oblique shift (+depth/2, -depth).
function geom(x,y,ch){
  const d=DEPTH[ch]??7, sx=d*.5, sy=d;
  const bx=OX+x*PX+4, by=OY+y*PY+8, w=PX-8, h=PY-16;
  return { d,sx,sy,bx,by,w,h, tx:bx+sx, ty:by-sy,
    gx:bx+w/2+sx, gy:by+h-4-sy };        // ground point a unit stands on
}
export function tileAtPixel(mx,my){
  const x=Math.floor((mx-OX)/PX), y=Math.floor((my-OY)/PY);
  return { x:Math.max(0,Math.min(W-1,x)), y:Math.max(0,Math.min(H-1,y)) };
}
// Push destinations for a RING, mirroring engine.applyRing exactly:
// one tile away from the bell along the dominant axis, if that tile is
// in board, passable and empty. Verified against applyRing in tests.
export function ringGhosts(state,bell,radius){
  const out=[];
  for(const e of state.units.filter(u=>u.side==='wraith'&&u.hp>0&&dist(u,bell)<=radius)){
    let dest={x:e.x,y:e.y};
    if(!e.pushImmune){
      const dx=Math.sign(e.x-bell.x), dy=Math.sign(e.y-bell.y);
      const nx=e.x+(Math.abs(e.x-bell.x)>=Math.abs(e.y-bell.y)?dx:0);
      const ny=e.y+(Math.abs(e.x-bell.x)>=Math.abs(e.y-bell.y)?0:dy);
      const ch=(state.rows[ny]||'')[nx];
      const occupied=state.units.some(u=>u.hp>0&&u.x===nx&&u.y===ny)||
        state.bells.some(b=>b.hp>0&&b.x===nx&&b.y===ny);
      if(nx>=0&&ny>=0&&nx<W&&ny<H&&ch!=='W'&&ch!=='#'&&!occupied) dest={x:nx,y:ny};
    }
    out.push({ unit:e, dest, moved:dest.x!==e.x||dest.y!==e.y });
  }
  return out;
}
// Full arrows only for intents that matter this decision: aimed at a
// bell, at the active warden, or belonging to the hovered target.
// Capped at 3; every other wraith shows a small red chevron instead.
function relevantIntents(state,view){
  const all=state.units.filter(u=>u.side==='wraith'&&u.hp>0&&u.intent&&u.intent.type!=='none'&&u.intent.type!=='stunned');
  const score=e=>(e.intent.type==='bell'?0:0)+
    (view.selected&&e.intent.target===view.selected?-2:0)+
    (view.hoverTarget===e?-1:0)+(e.intent.type==='bell'?-3:0);
  const sorted=all.filter(e=>e.intent.type==='bell'||
      (view.selected&&e.intent.target===view.selected)||view.hoverTarget===e)
    .sort((a,b)=>score(a)-score(b)||b.intent.dmg-a.intent.dmg);
  const seen=new Set(), out=[];
  for(const e of sorted){
    if(e.intent.type!=='bell'&&seen.has(e.intent.target)) continue;
    seen.add(e.intent.target); out.push(e);
    if(out.length===3) break;
  }
  return out;
}
export function drawBoard(ctx,state,view){
  const t=view.time||0;
  const g=ctx.createRadialGradient(468,340,140,468,340,720);
  g.addColorStop(0,'#14293f'); g.addColorStop(1,'#081120');
  ctx.fillStyle=g; ctx.fillRect(0,0,BOARD_W,BOARD_H);
  // ground shadow under the whole slab field
  ctx.fillStyle='rgba(0,0,0,.45)'; rr(ctx,OX+2,OY+16,W*PX+14,H*PY+6,18); ctx.fill();
  // painter order: rows back to front, tiles right to left (oblique shift)
  for(let y=0;y<H;y++){
    for(let x=W-1;x>=0;x--) drawTile(ctx,state,x,y,view,t);
    for(const b of state.bells) if(b.hp>0&&b.y===y) drawBell(ctx,state,b,t,view);
    const rowUnits=state.units.filter(u=>u.hp>0&&u.y===y).sort((a,b)=>a.x-b.x);
    for(const u of rowUnits) drawUnit(ctx,state,u,view,t);
  }
  if(view.ring) drawRingWave(ctx,state,view,t);
  drawIntents(ctx,state,view);
  drawOverlays(ctx,state,view,t);
}
function drawTile(ctx,state,x,y,view,t){
  const ch=state.rows[y][x], m=geom(x,y,ch);
  // front + right faces first, then the lit top
  ctx.fillStyle=FRONT[ch]||FRONT['.'];
  ctx.beginPath(); ctx.moveTo(m.tx,m.ty+m.h); ctx.lineTo(m.tx+m.w,m.ty+m.h);
  ctx.lineTo(m.bx+m.w,m.by+m.h); ctx.lineTo(m.bx,m.by+m.h); ctx.closePath(); ctx.fill();
  ctx.fillStyle=RIGHT[ch]||RIGHT['.'];
  ctx.beginPath(); ctx.moveTo(m.tx+m.w,m.ty); ctx.lineTo(m.tx+m.w,m.ty+m.h);
  ctx.lineTo(m.bx+m.w,m.by+m.h); ctx.lineTo(m.bx+m.w,m.by); ctx.closePath(); ctx.fill();
  const top=Array.isArray(TOP[ch])?TOP[ch][(x+y)%2]:(TOP[ch]||TOP['.'][0]);
  ctx.fillStyle=top; ctx.fillRect(m.tx,m.ty,m.w,m.h);
  const sheen=ctx.createLinearGradient(m.tx,m.ty,m.tx+m.w,m.ty+m.h);
  sheen.addColorStop(0,'rgba(255,255,255,.10)'); sheen.addColorStop(.5,'rgba(255,255,255,0)');
  sheen.addColorStop(1,'rgba(0,0,0,.16)');
  ctx.fillStyle=sheen; ctx.fillRect(m.tx,m.ty,m.w,m.h);
  ctx.strokeStyle='rgba(190,230,255,.13)'; ctx.lineWidth=1;
  ctx.strokeRect(m.tx+.5,m.ty+.5,m.w-1,m.h-1);
  const r1=hash(x,y), r2=hash(y,x+9);
  if(ch==='.'){
    ctx.strokeStyle='rgba(94,234,212,.18)'; ctx.lineWidth=2; ctx.lineCap='round';
    for(let i=0;i<2;i++){ const gx=m.tx+14+hash(x*3+i,y)*54, gy=m.ty+16+hash(x,y*3+i)*40;
      ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(gx-3,gy-7); ctx.moveTo(gx+4,gy); ctx.lineTo(gx+6,gy-8); ctx.stroke(); }
    if(r1>.72){ ctx.fillStyle='rgba(203,213,225,.35)';
      ctx.beginPath(); ctx.ellipse(m.tx+18+r2*46,m.ty+18+r1*34,4,2.6,0,0,7); ctx.fill(); }
  }
  if(ch==='F'){
    pine(ctx,m.tx+24,m.ty+52,34); pine(ctx,m.tx+58,m.ty+44,27); pine(ctx,m.tx+42,m.ty+60,40);
  }
  if(ch==='H'){
    ctx.strokeStyle='rgba(0,0,0,.28)'; ctx.lineWidth=2;
    for(let i=1;i<3;i++){ ctx.beginPath();
      ctx.moveTo(m.tx+4,m.ty+m.h+ (m.d*i/3)-2); ctx.lineTo(m.tx+m.w-4,m.ty+m.h+(m.d*i/3)-2); ctx.stroke(); }
    ctx.strokeStyle='rgba(253,230,138,.30)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(m.tx+m.w/2,m.ty+m.h/2,30,17,0,0,7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(m.tx+m.w/2,m.ty+m.h/2,18,10,0,0,7); ctx.stroke();
    ctx.fillStyle='#a8a29e';
    ctx.beginPath(); ctx.moveTo(m.tx+12,m.ty+58); ctx.lineTo(m.tx+24,m.ty+38); ctx.lineTo(m.tx+36,m.ty+58); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#d6d3d1';
    ctx.beginPath(); ctx.moveTo(m.tx+24,m.ty+38); ctx.lineTo(m.tx+30,m.ty+48); ctx.lineTo(m.tx+24,m.ty+52); ctx.lineTo(m.tx+19,m.ty+47); ctx.closePath(); ctx.fill();
  }
  if(ch==='W'){
    ctx.strokeStyle='rgba(125,211,252,.55)'; ctx.lineWidth=2.4; ctx.lineCap='round';
    for(let i=0;i<2;i++){ const wy=m.ty+20+i*22+Math.sin(t/600+x+i)*1.6;
      ctx.beginPath(); ctx.arc(m.tx+22+((x+i)%2)*30,wy,9,Math.PI*.15,Math.PI*.85); ctx.stroke(); }
    ctx.fillStyle='rgba(186,230,253,.5)';
    ctx.beginPath(); ctx.ellipse(m.tx+16+r1*50,m.ty+12+r2*42,5,2,0,0,7); ctx.fill();
  }
  if(ch==='#'){
    ctx.fillStyle='#5b6f86'; ctx.fillRect(m.tx,m.ty,m.w,10);
    ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=2;
    ctx.strokeRect(m.tx+12,m.ty+18,26,18); ctx.strokeRect(m.tx+44,m.ty+18,26,18);
    ctx.beginPath(); ctx.moveTo(m.tx+6,m.ty+m.h+12); ctx.lineTo(m.tx+m.w-6,m.ty+m.h+12); ctx.stroke();
  }
  if(ch==='R'){
    for(const [ox,oy,s] of [[24,46,13],[54,36,10],[44,56,8]]){
      ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(m.tx+ox,m.ty+oy+5,s,4,0,0,7); ctx.fill();
      ctx.fillStyle='#8b9bb0'; ctx.beginPath();
      ctx.moveTo(m.tx+ox-s,m.ty+oy+4); ctx.lineTo(m.tx+ox-s*.3,m.ty+oy-s); ctx.lineTo(m.tx+ox+s*.7,m.ty+oy-s*.5);
      ctx.lineTo(m.tx+ox+s,m.ty+oy+4); ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.28)'; ctx.beginPath();
      ctx.moveTo(m.tx+ox-s*.3,m.ty+oy-s); ctx.lineTo(m.tx+ox+s*.7,m.ty+oy-s*.5); ctx.lineTo(m.tx+ox,m.ty+oy); ctx.closePath(); ctx.fill();
    }
  }
  if(ch==='G'||ch==='S'){
    ctx.strokeStyle=ch==='G'?'#facc15':'#2dd4bf'; ctx.lineWidth=4;
    rr(ctx,m.tx+9,m.ty+7,m.w-18,m.h-14,9); ctx.stroke();
    label(ctx,m.gx,m.ty+40,ch==='G'?'GATE':'SEIZE',ch==='G'?'#fde68a':'#99f6e4',15);
  }
  // overlays painted on the top face
  if(view.moveTiles&&view.moveTiles.has(x+','+y)){
    ctx.fillStyle='rgba(56,189,248,.48)'; ctx.fillRect(m.tx+2,m.ty+2,m.w-4,m.h-4);
    ctx.strokeStyle='rgba(186,230,253,.55)'; ctx.lineWidth=2; ctx.strokeRect(m.tx+3,m.ty+3,m.w-6,m.h-6);
    ctx.fillStyle='rgba(224,242,254,.95)'; ctx.beginPath(); ctx.arc(m.gx,m.ty+m.h/2,4.5,0,7); ctx.fill();
  }
  if(view.attackTiles&&view.attackTiles.some(([ax,ay])=>ax===x&&ay===y)){
    ctx.fillStyle='rgba(248,113,113,.10)'; ctx.fillRect(m.tx+2,m.ty+2,m.w-4,m.h-4);
    if(state.units.some(u=>u.side==='wraith'&&u.hp>0&&u.x===x&&u.y===y))
      brackets(ctx,m,'rgba(248,113,113,.95)',3.5);
  }
  if(view.cursor&&view.cursor.x===x&&view.cursor.y===y) brackets(ctx,m,'rgba(255,255,255,.95)',3.5);
}
function pine(ctx,cx,baseY,h){
  ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx,baseY+3,h*.34,4.5,0,0,7); ctx.fill();
  ctx.fillStyle='#5b3a1e'; ctx.fillRect(cx-2.5,baseY-8,5,9);
  for(let i=0;i<3;i++){
    const w=h*(.62-i*.16), yb=baseY-6-i*h*.27, yt=yb-h*.42;
    ctx.fillStyle=i===2?'#22c55e':'#15803d';
    ctx.beginPath(); ctx.moveTo(cx-w/2,yb); ctx.lineTo(cx,yt); ctx.lineTo(cx+w/2,yb); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.moveTo(cx,yt); ctx.lineTo(cx+w/2,yb); ctx.lineTo(cx,yb); ctx.closePath(); ctx.fill();
  }
}
function brackets(ctx,m,color,lw){
  const x=m.tx+4,y=m.ty+4,w=m.w-8,h=m.h-8,L=15;
  ctx.strokeStyle=color; ctx.lineWidth=lw; ctx.lineCap='round';
  for(const [cx,cy,dx,dy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){
    ctx.beginPath(); ctx.moveTo(cx+dx*L,cy); ctx.lineTo(cx,cy); ctx.lineTo(cx,cy+dy*L); ctx.stroke(); }
}
function label(ctx,x,y,text,color,size){
  ctx.font='900 '+size+'px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.lineWidth=4.5; ctx.strokeStyle='rgba(2,8,20,.78)'; ctx.strokeText(text,x,y);
  ctx.fillStyle=color; ctx.fillText(text,x,y);
}
function groundRing(ctx,cx,cy,rx,color,lw,dash){
  ctx.strokeStyle=color; ctx.lineWidth=lw; ctx.setLineDash(dash||[]);
  ctx.beginPath(); ctx.ellipse(cx,cy,rx,rx*.34,0,0,7); ctx.stroke(); ctx.setLineDash([]);
}
function drawBell(ctx,state,b,t,view){
  const m=geom(b.x,b.y,state.rows[b.y][b.x]);
  const cx=m.gx, gy=m.gy+4, sway=Math.sin(t/700)*1.6;
  const glow=ctx.createRadialGradient(cx,gy-46,8,cx,gy-46,104);
  glow.addColorStop(0,'rgba(250,204,21,.42)'); glow.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(cx,gy-46,104,0,7); ctx.fill();
  groundRing(ctx,cx,gy+2,44,'rgba(250,204,21,.85)',3.5);
  groundRing(ctx,cx,gy+2,34,'rgba(253,230,138,.4)',2);
  // plinth slab
  ctx.fillStyle='#3f2c14'; ctx.beginPath();
  ctx.moveTo(cx-38,gy-8); ctx.lineTo(cx+38,gy-8); ctx.lineTo(cx+44,gy+2); ctx.lineTo(cx-32,gy+2); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#6b4a1f'; ctx.fillRect(cx-38,gy-14,76,7);
  // posts with side faces + beam
  for(const px of [cx-36,cx+27]){
    ctx.fillStyle='#4a2f12'; ctx.fillRect(px+7,gy-92,5,80);
    ctx.fillStyle='#7c4a1d'; ctx.fillRect(px,gy-92,9,80);
    ctx.fillStyle='rgba(255,255,255,.14)'; ctx.fillRect(px,gy-92,3,80);
  }
  ctx.fillStyle='#4a2f12'; ctx.fillRect(cx-40,gy-100,86,7);
  ctx.fillStyle='#8a5a24'; ctx.fillRect(cx-43,gy-104,86,8);
  // bell body
  const grad=ctx.createLinearGradient(cx-27,gy-92,cx+27,gy-30);
  grad.addColorStop(0,'#fde68a'); grad.addColorStop(.5,'#f59e0b'); grad.addColorStop(1,'#b45309');
  ctx.fillStyle=grad; ctx.beginPath();
  ctx.moveTo(cx-9+sway,gy-94);
  ctx.quadraticCurveTo(cx-27+sway,gy-66,cx-29+sway,gy-38);
  ctx.lineTo(cx+29+sway,gy-38);
  ctx.quadraticCurveTo(cx+27+sway,gy-66,cx+9+sway,gy-94);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(120,53,15,.38)'; ctx.beginPath();
  ctx.moveTo(cx+8+sway,gy-94); ctx.quadraticCurveTo(cx+27+sway,gy-66,cx+29+sway,gy-38);
  ctx.lineTo(cx+12+sway,gy-38); ctx.quadraticCurveTo(cx+14+sway,gy-66,cx+8+sway,gy-94);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='#92400e'; ctx.fillRect(cx-29+sway,gy-42,58,6);
  ctx.beginPath(); ctx.arc(cx+sway,gy-29,7.5,0,7); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.6)';
  ctx.beginPath(); ctx.ellipse(cx-14+sway,gy-70,5,16,.28,0,7); ctx.fill();
  // bell HP: segmented bar on the plinth
  const seg=12, filled=Math.round(b.hp/b.maxHp*seg), bw=66, pw=bw/seg;
  for(let i=0;i<seg;i++){
    ctx.fillStyle=i<filled?'#facc15':'rgba(255,255,255,.18)';
    rr(ctx,cx-bw/2+i*pw+1,gy+7,pw-2,6,2); ctx.fill();
  }
}
function drawRingWave(ctx,state,view,t){
  const {bell,radius,targets}=view.ring;
  const m=geom(bell.x,bell.y,state.rows[bell.y][bell.x]);
  const cx=m.gx, cy=m.gy+2, maxRx=(radius+.45)*PX;
  // gold wave rolling out over the ground
  for(let i=0;i<3;i++){
    const p=((t/1500)+i/3)%1, rx=44+p*(maxRx-44);
    groundRing(ctx,cx,cy,rx,'rgba(250,204,21,'+(0.85*(1-p)+0.12)+')',4.5-p*2);
  }
  groundRing(ctx,cx,cy,maxRx,'rgba(250,204,21,.55)',3,[10,8]);
  // ghost tiles: where each wraith lands, with the push arrow
  for(const g of targets){
    if(!g.moved) continue;
    const dm=geom(g.dest.x,g.dest.y,state.rows[g.dest.y][g.dest.x]);
    ctx.fillStyle='rgba(250,204,21,.22)'; ctx.fillRect(dm.tx+3,dm.ty+3,dm.w-6,dm.h-6);
    ctx.strokeStyle='#fde68a'; ctx.lineWidth=3; ctx.setLineDash([8,6]);
    ctx.strokeRect(dm.tx+5,dm.ty+5,dm.w-10,dm.h-10); ctx.setLineDash([]);
    wraithSilhouette(ctx,dm.gx,dm.gy,'rgba(253,230,138,.55)');
    const um=geom(g.unit.x,g.unit.y,state.rows[g.unit.y][g.unit.x]);
    arrow(ctx,um.gx,um.gy-30,dm.gx,dm.gy-30,'#fde68a',5,true);
  }
}
function arrow(ctx,sx,sy,tx,ty,color,lw,dashed){
  const ang=Math.atan2(ty-sy,tx-sx);
  const ex=tx-Math.cos(ang)*16, ey=ty-Math.sin(ang)*16;
  ctx.strokeStyle=color; ctx.lineWidth=lw; ctx.lineCap='round';
  ctx.setLineDash(dashed?[9,7]:[]);
  ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=color; ctx.beginPath();
  ctx.moveTo(tx,ty);
  ctx.lineTo(ex-Math.cos(ang-.48)*17,ey-Math.sin(ang-.48)*17);
  ctx.lineTo(ex-Math.cos(ang+.48)*17,ey-Math.sin(ang+.48)*17);
  ctx.closePath(); ctx.fill();
  return ang;
}
function drawIntents(ctx,state,view){
  const rel=relevantIntents(state,view);
  for(const e of state.units.filter(u=>u.side==='wraith'&&u.hp>0)){
    const m=geom(e.x,e.y,state.rows[e.y][e.x]);
    if(!e.intent||e.intent.type==='none'||e.intent.type==='stunned') continue;
    if(!rel.includes(e)){
      // chevron: this wraith will act, but it is not this decision
      ctx.fillStyle='rgba(239,68,68,.9)'; ctx.beginPath();
      ctx.moveTo(m.gx+24,m.gy-74); ctx.lineTo(m.gx+34,m.gy-74); ctx.lineTo(m.gx+29,m.gy-65);
      ctx.closePath(); ctx.fill();
      continue;
    }
    const tg=e.intent.target;
    const tm=geom(tg.x,tg.y,state.rows[tg.y][tg.x]);
    const sx=m.gx, sy=m.gy-34, tx=tm.gx, ty=tm.gy-(tg.isBell?52:34);
    const ang=Math.atan2(ty-sy,tx-sx);
    arrow(ctx,sx+Math.cos(ang)*30,sy+Math.sin(ang)*30,tx-Math.cos(ang)*26,ty-Math.sin(ang)*26,'#ef4444',5.5,true);
    // damage badge near the target, offset off the arrow line
    const bx=sx+(tx-sx)*.8-Math.sin(ang)*20, by=sy+(ty-sy)*.8+Math.cos(ang)*20;
    ctx.fillStyle='#991b1b'; ctx.beginPath(); ctx.arc(bx,by,15,0,7); ctx.fill();
    ctx.strokeStyle='#fecaca'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(bx,by,15,0,7); ctx.stroke();
    label(ctx,bx,by+1,'-'+e.intent.dmg,'#fff',14);
  }
}
function wraithSilhouette(ctx,cx,gy,color){
  ctx.fillStyle=color; ctx.beginPath();
  ctx.moveTo(cx-19,gy);
  for(let i=0;i<=4;i++) ctx.lineTo(cx-19+i*9.5,gy-(i%2?8:0));
  ctx.quadraticCurveTo(cx+23,gy-34,cx,gy-52);
  ctx.quadraticCurveTo(cx-23,gy-34,cx-19,gy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(113,63,18,.85)';
  ctx.beginPath(); ctx.arc(cx-4,gy-36,2.4,0,7); ctx.arc(cx+4,gy-36,2.4,0,7); ctx.fill();
}
function drawUnit(ctx,state,u,view,t){
  const m=geom(u.x,u.y,state.rows[u.y][u.x]);
  const cx=m.gx, gy=m.gy, bob=Math.sin(t/520+u.x*1.7+u.y)*1.4;
  ctx.fillStyle='rgba(0,0,0,.45)';
  ctx.beginPath(); ctx.ellipse(cx,gy+3,25,7.5,0,0,7); ctx.fill();
  if(view.selected===u) groundRing(ctx,cx,gy+3,34,'#facc15',4);
  if(view.acting===u) groundRing(ctx,cx,gy+3,34,'#ef4444',4);
  if(u.side==='warden') drawWarden(ctx,u,cx,gy,bob);
  else drawWraith(ctx,u,cx,gy,bob);
  if(u.acted&&u.side==='warden'){
    ctx.fillStyle='rgba(2,8,20,.42)';
    ctx.beginPath(); ctx.ellipse(cx,gy-30,27,34,0,0,7); ctx.fill();
  }
}
function drawWarden(ctx,u,cx,gy,bob){
  // cloak with shaded right side
  ctx.fillStyle=u.dark; ctx.beginPath();
  ctx.moveTo(cx-21,gy); ctx.quadraticCurveTo(cx-24,gy-38,cx,gy-46);
  ctx.quadraticCurveTo(cx+24,gy-38,cx+21,gy); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.30)'; ctx.beginPath();
  ctx.moveTo(cx+4,gy-45); ctx.quadraticCurveTo(cx+24,gy-38,cx+21,gy);
  ctx.lineTo(cx+7,gy); ctx.quadraticCurveTo(cx+10,gy-24,cx+4,gy-45); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.16)'; ctx.beginPath();
  ctx.moveTo(cx-21,gy); ctx.quadraticCurveTo(cx-24,gy-38,cx-8,gy-44);
  ctx.quadraticCurveTo(cx-14,gy-22,cx-13,gy); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#2dd4bf'; rr(ctx,cx-13,gy-40+bob,26,7,3.5); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.25)'; rr(ctx,cx+3,gy-40+bob,10,7,3.5); ctx.fill();
  // belt + boots
  ctx.fillStyle='#3f2c14'; ctx.fillRect(cx-15,gy-16,30,6);
  ctx.fillStyle='#facc15'; ctx.fillRect(cx-3,gy-16,7,6);
  // hood + face
  ctx.fillStyle=u.color; ctx.beginPath(); ctx.arc(cx,gy-50+bob,15,0,7); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.22)'; ctx.beginPath(); ctx.arc(cx+6,gy-50+bob,11,-1.1,1.1); ctx.fill();
  ctx.fillStyle='#fde8c8'; ctx.beginPath(); ctx.arc(cx,gy-48+bob,9.5,0,7); ctx.fill();
  ctx.fillStyle='#1e293b';
  ctx.beginPath(); ctx.arc(cx-3.4,gy-49+bob,1.9,0,7); ctx.arc(cx+3.4,gy-49+bob,1.9,0,7); ctx.fill();
  ctx.strokeStyle='rgba(30,41,59,.7)'; ctx.lineWidth=1.6; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(cx,gy-44+bob,3.4,.25,Math.PI-.25); ctx.stroke();
  // weapons by role
  ctx.lineCap='round';
  if(u.id==='mara'){
    ctx.strokeStyle='#cbd5e1'; ctx.lineWidth=4.5;
    ctx.beginPath(); ctx.moveTo(cx+17,gy-2); ctx.lineTo(cx+29,gy-66); ctx.stroke();
    ctx.fillStyle='#f8fafc'; ctx.beginPath();
    ctx.moveTo(cx+31,gy-80); ctx.lineTo(cx+23,gy-62); ctx.lineTo(cx+34,gy-63); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#f59e0b'; ctx.beginPath(); ctx.arc(cx+24,gy-56,4,0,7); ctx.fill();
  }
  if(u.id==='tobin'){
    ctx.strokeStyle='#7c4a1d'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(cx+8,gy-34); ctx.lineTo(cx+34,gy-40); ctx.stroke();
    ctx.lineWidth=4; ctx.beginPath(); ctx.arc(cx+30,gy-40,15,-1.25,1.25); ctx.stroke();
    ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx+36,gy-54); ctx.lineTo(cx+36,gy-26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+18,gy-38); ctx.lineTo(cx+40,gy-42); ctx.stroke();
  }
  if(u.id==='sef'){
    ctx.strokeStyle='#7c4a1d'; ctx.lineWidth=4.5;
    ctx.beginPath(); ctx.moveTo(cx+16,gy-18); ctx.lineTo(cx+27,gy-44); ctx.stroke();
    const grad=ctx.createLinearGradient(cx+18,gy-58,cx+38,gy-40);
    grad.addColorStop(0,'#fde68a'); grad.addColorStop(1,'#b45309');
    ctx.fillStyle=grad; ctx.beginPath();
    ctx.moveTo(cx+23,gy-58); ctx.quadraticCurveTo(cx+17,gy-46,cx+17,gy-41);
    ctx.lineTo(cx+39,gy-41); ctx.quadraticCurveTo(cx+39,gy-46,cx+33,gy-58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='#92400e'; ctx.beginPath(); ctx.arc(cx+28,gy-37,3.6,0,7); ctx.fill();
  }
  if(u.id==='wren'){
    ctx.fillStyle=u.color; ctx.beginPath();
    ctx.moveTo(cx-4,gy-63+bob); ctx.lineTo(cx+9,gy-72+bob); ctx.lineTo(cx+8,gy-58+bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(cx+16,gy-24); ctx.lineTo(cx+30,gy-40); ctx.stroke();
    ctx.fillStyle='#f8fafc'; ctx.beginPath();
    ctx.moveTo(cx+34,gy-46); ctx.lineTo(cx+26,gy-34); ctx.lineTo(cx+32,gy-33); ctx.closePath(); ctx.fill();
  }
}
function drawWraith(ctx,u,cx,gy,bob){
  const s=u.boss?1.3:1;
  ctx.save(); ctx.translate(cx,gy); ctx.scale(s,s); ctx.translate(-cx,-gy);
  ctx.globalAlpha=u.kind==='wisp'?.82:.96;
  ctx.fillStyle=u.color; ctx.beginPath();
  ctx.moveTo(cx-21,gy);
  for(let i=0;i<=4;i++) ctx.lineTo(cx-21+i*10.5,gy-(i%2?9:0));
  ctx.quadraticCurveTo(cx+25,gy-36,cx,gy-56);
  ctx.quadraticCurveTo(cx-25,gy-36,cx-21,gy);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha=1;
  ctx.fillStyle='rgba(30,10,50,.34)'; ctx.beginPath();
  ctx.moveTo(cx+5,gy-54); ctx.quadraticCurveTo(cx+25,gy-36,cx+21,gy);
  ctx.lineTo(cx+8,gy-4); ctx.quadraticCurveTo(cx+11,gy-30,cx+5,gy-54); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.20)'; ctx.beginPath();
  ctx.moveTo(cx-21,gy); ctx.quadraticCurveTo(cx-25,gy-36,cx-9,gy-50);
  ctx.quadraticCurveTo(cx-15,gy-26,cx-13,gy-2); ctx.closePath(); ctx.fill();
  // void face + ember eyes
  ctx.fillStyle='#0b0f1e'; ctx.beginPath(); ctx.ellipse(cx,gy-40+bob,11,13,0,0,7); ctx.fill();
  ctx.fillStyle='#fb2c4d';
  ctx.shadowColor='#fb2c4d'; ctx.shadowBlur=7;
  ctx.beginPath(); ctx.arc(cx-4.2,gy-41+bob,2.6,0,7); ctx.arc(cx+4.2,gy-41+bob,2.6,0,7); ctx.fill();
  ctx.shadowBlur=0;
  if(u.kind==='hound'){
    ctx.fillStyle=u.color;
    ctx.beginPath(); ctx.moveTo(cx-14,gy-52); ctx.lineTo(cx-19,gy-68); ctx.lineTo(cx-6,gy-58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx+14,gy-52); ctx.lineTo(cx+19,gy-68); ctx.lineTo(cx+6,gy-58); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#0b0f1e'; ctx.beginPath(); ctx.ellipse(cx,gy-31+bob,5,3.6,0,0,7); ctx.fill();
  }
  if(u.kind==='archer'){
    ctx.strokeStyle='#4a2f12'; ctx.lineWidth=4.5; ctx.lineCap='round';
    ctx.beginPath(); ctx.arc(cx+24,gy-32,17,-1.3,1.3); ctx.stroke();
    ctx.strokeStyle='rgba(226,232,240,.85)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx+29,gy-48); ctx.lineTo(cx+29,gy-16); ctx.stroke();
  }
  if(u.kind==='eater'){
    const grad=ctx.createLinearGradient(cx-10,gy-26,cx+10,gy-6);
    grad.addColorStop(0,'#fde68a'); grad.addColorStop(1,'#b45309');
    ctx.fillStyle=grad; ctx.beginPath();
    ctx.moveTo(cx-4,gy-25); ctx.quadraticCurveTo(cx-11,gy-14,cx-11,gy-9);
    ctx.lineTo(cx+11,gy-9); ctx.quadraticCurveTo(cx+11,gy-14,cx+4,gy-25); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#7f1d1d'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(cx-8,gy-22); ctx.lineTo(cx+7,gy-10); ctx.stroke();
  }
  if(u.kind==='wisp'){
    ctx.strokeStyle='rgba(226,232,240,.8)'; ctx.lineWidth=3; ctx.lineCap='round';
    ctx.beginPath(); ctx.arc(cx,gy-16,9,.4,4.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx+2,gy-16,4.5,4.8,1.2,true); ctx.stroke();
  }
  if(u.kind==='brute'){
    ctx.fillStyle='#7f1d1d'; rr(ctx,cx-19,gy-30,38,24,7); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.22)'; rr(ctx,cx-19,gy-30,38,7,4); ctx.fill();
    ctx.fillStyle='#fca5a5';
    for(const ox of [-12,0,12]){ ctx.beginPath(); ctx.arc(cx+ox,gy-18,3,0,7); ctx.fill(); }
  }
  if(u.kind==='piper'||u.boss){
    ctx.strokeStyle='#fde68a'; ctx.lineWidth=4.5; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(cx+13,gy-30); ctx.lineTo(cx+29,gy-52); ctx.stroke();
    ctx.fillStyle='#fde68a'; ctx.beginPath(); ctx.arc(cx+30,gy-54,4.5,0,7); ctx.fill();
  }
  if(u.kind==='imp'){
    ctx.fillStyle='#fff7ed'; ctx.beginPath(); ctx.arc(cx,gy-16,8,0,7); ctx.fill();
    ctx.fillStyle='#f97316'; ctx.beginPath();
    ctx.moveTo(cx-5,gy-12); ctx.quadraticCurveTo(cx,gy-30,cx+5,gy-12);
    ctx.quadraticCurveTo(cx,gy-6,cx-5,gy-12); ctx.closePath(); ctx.fill();
  }
  if(u.boss){
    ctx.fillStyle='#facc15'; ctx.beginPath();
    ctx.moveTo(cx-13,gy-56); ctx.lineTo(cx-13,gy-68); ctx.lineTo(cx-5,gy-60);
    ctx.lineTo(cx,gy-71); ctx.lineTo(cx+5,gy-60); ctx.lineTo(cx+13,gy-68);
    ctx.lineTo(cx+13,gy-56); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function hpPips(ctx,cx,gy,u){
  const seg=Math.ceil(u.maxHp/2), filled=Math.max(0,Math.round(u.hp/u.maxHp*seg));
  const total=Math.min(62,seg*7), pw=total/seg;
  ctx.fillStyle='rgba(2,8,20,.72)'; rr(ctx,cx-total/2-3,gy+6,total+6,11,5); ctx.fill();
  for(let i=0;i<seg;i++){
    ctx.fillStyle=i<filled?(u.side==='warden'?'#2dd4bf':'#fb7185'):'rgba(255,255,255,.16)';
    rr(ctx,cx-total/2+i*pw+1,gy+8.5,pw-2,6,2); ctx.fill();
  }
}
function shortName(u){
  if(u.side==='warden') return u.name.toUpperCase();
  return u.kind==='eater'?'EATER':u.kind.toUpperCase();
}
function drawOverlays(ctx,state,view,t){
  const active=view.acting||view.selected;
  const targets=new Set();
  if(view.ring) for(const g of view.ring.targets) targets.add(g.unit);
  if(view.hoverTarget) targets.add(view.hoverTarget);
  // boss counter-bell ground ring
  const boss=state.units.find(u=>u.boss&&u.hp>0);
  if(boss){
    const m=geom(boss.x,boss.y,state.rows[boss.y][boss.x]);
    groundRing(ctx,m.gx,m.gy+3,2.45*PX,'rgba(192,132,252,.38)',3,[10,8]);
    label(ctx,m.gx,m.gy+96,'COUNTER-BELL','rgba(216,180,254,.95)',12);
  }
  for(const u of state.units.filter(u=>u.hp>0)){
    const m=geom(u.x,u.y,state.rows[u.y][u.x]);
    hpPips(ctx,m.gx,m.gy,u);
    const isActive=u===active, isTarget=targets.has(u);
    if(isActive||isTarget){
      const text=shortName(u)+(isTarget&&view.hoverTarget===u?' '+u.hp+'/'+u.maxHp:'');
      ctx.font='900 14px system-ui,sans-serif';
      const w=ctx.measureText(text).width+18;
      const lx=Math.max(w/2+4,Math.min(BOARD_W-w/2-4,m.gx));
      const ly=Math.max(16,m.gy-(u.boss?112:94));
      ctx.fillStyle=isActive?'rgba(113,63,18,.94)':'rgba(2,8,20,.82)';
      rr(ctx,lx-w/2,ly-11,w,22,11); ctx.fill();
      ctx.strokeStyle=isActive?'#facc15':(u.side==='warden'?'#2dd4bf':'#fb7185');
      ctx.lineWidth=2; rr(ctx,lx-w/2,ly-11,w,22,11); ctx.stroke();
      label(ctx,lx,ly+1,text,isActive?'#fde68a':'#fff',14);
    }
    // STUN badge: predicted by the ring preview, or already stunned
    const stunned=u.stun>0||(view.ring&&targets.has(u));
    if(stunned&&u.side==='wraith'){
      const bx=m.gx, by=m.gy-70;
      ctx.fillStyle='#facc15'; rr(ctx,bx-25,by-10,50,20,10); ctx.fill();
      ctx.strokeStyle='#713f12'; ctx.lineWidth=2; rr(ctx,bx-25,by-10,50,20,10); ctx.stroke();
      ctx.font='900 12px system-ui,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#713f12'; ctx.fillText('STUN',bx,by+1);
    }
  }
  // bell label only when it is the ring bell or an intent target
  const rel=relevantIntents(state,view);
  for(const b of state.bells.filter(b=>b.hp>0)){
    const targeted=rel.some(e=>e.intent.target===b)||(view.ring&&view.ring.bell===b);
    if(!targeted) continue;
    const m=geom(b.x,b.y,state.rows[b.y][b.x]);
    label(ctx,m.gx,Math.max(18,m.gy-118),'BELL '+b.hp+'/'+b.maxHp,'#fde68a',16);
  }
  for(const f of (view.floaters||[])){
    const m=geom(f.x,f.y,state.rows[f.y][f.x]);
    const fx=Math.max(96,Math.min(BOARD_W-96,m.gx));
    label(ctx,fx,Math.max(30,m.gy-142),f.text,f.color||'#fde68a',27);
  }
}
export { label, rr };
