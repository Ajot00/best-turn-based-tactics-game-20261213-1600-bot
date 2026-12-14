// SWARMWARD art: painterly meadow, characterful bees and wasps.
// Everything is drawn with canvas shapes; no images, no network.
export function rr(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function hash(n){ let h = Math.sin(n*127.1)*43758.5453; return h - Math.floor(h); }

export function drawBackdrop(ctx,W,H){
  const sky = ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#bfe6f2'); sky.addColorStop(.35,'#e8f3d8');
  sky.addColorStop(1,'#cfe8b8');
  ctx.fillStyle = sky; ctx.fillRect(0,0,W,H);
  // sun with halo
  const sun = ctx.createRadialGradient(W-90,54,4,W-90,54,90);
  sun.addColorStop(0,'rgba(255,236,160,.95)'); sun.addColorStop(1,'rgba(255,236,160,0)');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(W-90,54,90,0,7); ctx.fill();
  ctx.fillStyle = '#ffdf6b'; ctx.beginPath(); ctx.arc(W-90,54,26,0,7); ctx.fill();
  // distant hills, two layers with rim light
  for (const [base,col,rim] of [[150,'#9ccb7e','#cdeaa9'],[185,'#7fb95f','#a9d98a']]){
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0,base);
    for (let x=0;x<=W;x+=80) ctx.quadraticCurveTo(x+40, base-46-hash(x+base)*30, x+80, base-8);
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0,base);
    for (let x=0;x<=W;x+=80) ctx.quadraticCurveTo(x+40, base-46-hash(x+base)*30, x+80, base-8);
    ctx.stroke();
  }
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const [cx,cy,s] of [[150,52,1],[420,36,.7],[760,58,.85],[1030,34,.6]]){
    for (const [dx,dy,r] of [[0,0,26],[24,4,20],[-24,5,18],[8,-9,18]]){
      ctx.beginPath(); ctx.arc(cx+dx*s,cy+dy*s,r*s,0,7); ctx.fill();
    }
  }
  // grain
  ctx.fillStyle = 'rgba(90,70,30,.05)';
  for (let i=0;i<260;i++) ctx.fillRect(hash(i*3)*W, hash(i*7)*H, 2, 2);
}

export function drawTile(ctx,x,y,s,terrain,parity,seedN){
  const greens = parity ? ['#8fce62','#7cc253'] : ['#7cc253','#6db347'];
  const g = ctx.createLinearGradient(x,y,x,y+s);
  g.addColorStop(0,greens[0]); g.addColorStop(1,greens[1]);
  ctx.fillStyle = g; rr(ctx,x+2,y+2,s-4,s-4,10); ctx.fill();
  ctx.strokeStyle = 'rgba(46,90,35,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  // grass blades, deterministic per tile
  ctx.strokeStyle = 'rgba(38,96,40,.5)'; ctx.lineWidth = 2; ctx.lineCap='round';
  for (let i=0;i<7;i++){
    const gx = x+10+hash(seedN*13+i)* (s-20), gy = y+s-10-hash(seedN*7+i)*10;
    ctx.beginPath(); ctx.moveTo(gx,gy);
    ctx.quadraticCurveTo(gx+3,gy-9,gx+6-hash(i+seedN)*10,gy-15); ctx.stroke();
  }
  if (terrain==='clover') drawClover(ctx,x+s/2,y+s/2,s*.34);
  if (terrain==='flower') drawSunflower(ctx,x+s/2,y+s/2,s*.4);
  if (terrain==='stone') drawStone(ctx,x+s/2,y+s/2,s*.42);
  if (terrain==='pond') drawPond(ctx,x,y,s,seedN);
}
function drawClover(ctx,cx,cy,r){
  ctx.strokeStyle='#2e7d32'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(cx,cy+r); ctx.quadraticCurveTo(cx-3,cy,cx,cy-r*.4); ctx.stroke();
  for (const [dx,dy] of [[-r*.45,-r*.35],[r*.45,-r*.35],[0,-r*.75]]){
    const g=ctx.createRadialGradient(cx+dx-r*.2,cy+dy-r*.2,2,cx+dx,cy+dy,r*.55);
    g.addColorStop(0,'#69c24a'); g.addColorStop(1,'#2e7d32');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx+dx,cy+dy,r*.52,0,7); ctx.fill();
  }
  ctx.fillStyle='#fff3f8';
  for (let i=0;i<5;i++){ const a=i/5*Math.PI*2;
    ctx.beginPath(); ctx.arc(cx+Math.cos(a)*r*.3,cy+r*.45+Math.sin(a)*r*.22,r*.17,0,7); ctx.fill(); }
  ctx.fillStyle='#f6c945'; ctx.beginPath(); ctx.arc(cx,cy+r*.45,r*.15,0,7); ctx.fill();
}
function drawSunflower(ctx,cx,cy,r){
  ctx.strokeStyle='#2e7d32'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.moveTo(cx,cy+r*1.05); ctx.quadraticCurveTo(cx+4,cy+r*.4,cx,cy); ctx.stroke();
  ctx.fillStyle='#3f9e4d';
  ctx.beginPath(); ctx.ellipse(cx-r*.5,cy+r*.6,r*.42,r*.18,-.6,0,7); ctx.fill();
  for (let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    ctx.save(); ctx.translate(cx,cy-r*.25); ctx.rotate(a);
    const g=ctx.createLinearGradient(0,0,r,0);
    g.addColorStop(0,'#ffb703'); g.addColorStop(1,'#ffd95e');
    ctx.fillStyle=g; ctx.beginPath();
    ctx.ellipse(r*.62,0,r*.5,r*.2,0,0,7); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle='#7a4a21'; ctx.beginPath(); ctx.arc(cx,cy-r*.25,r*.42,0,7); ctx.fill();
  ctx.fillStyle='#5b3517';
  for (let i=0;i<9;i++){ const a=i*2.4;
    ctx.beginPath(); ctx.arc(cx+Math.cos(a)*r*.24,cy-r*.25+Math.sin(a)*r*.24,r*.07,0,7); ctx.fill(); }
}
function drawStone(ctx,cx,cy,r){
  ctx.fillStyle='rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(cx,cy+r*.75,r*1.05,r*.3,0,0,7); ctx.fill();
  const g=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
  g.addColorStop(0,'#b8c0c8'); g.addColorStop(.55,'#8d979f'); g.addColorStop(1,'#6b757d');
  ctx.fillStyle=g; ctx.beginPath();
  ctx.moveTo(cx-r,cy+r*.7); ctx.lineTo(cx-r*.75,cy-r*.25); ctx.lineTo(cx-r*.15,cy-r*.8);
  ctx.lineTo(cx+r*.6,cy-r*.55); ctx.lineTo(cx+r,cy+r*.35); ctx.lineTo(cx+r*.55,cy+r*.75);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(cx-r*.7,cy-r*.2); ctx.lineTo(cx-r*.12,cy-r*.75); ctx.lineTo(cx+r*.55,cy-r*.5); ctx.stroke();
  ctx.fillStyle='rgba(90,160,80,.5)';
  ctx.beginPath(); ctx.ellipse(cx+r*.3,cy+r*.45,r*.4,r*.16,.3,0,7); ctx.fill();
}
function drawPond(ctx,x,y,s,seedN){
  const g=ctx.createLinearGradient(x,y,x,y+s);
  g.addColorStop(0,'#7fd4e8'); g.addColorStop(1,'#3d9dbd');
  ctx.fillStyle=g; rr(ctx,x+3,y+3,s-6,s-6,14); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)'; ctx.lineWidth=2.5; ctx.lineCap='round';
  for (let i=0;i<3;i++){
    const wy=y+s*(.3+i*.22), wx=x+s*(.2+hash(seedN+i)*.25);
    ctx.beginPath(); ctx.moveTo(wx,wy);
    ctx.quadraticCurveTo(wx+s*.16,wy-5,wx+s*.32,wy); ctx.stroke();
  }
  ctx.fillStyle='#3f9e4d';
  ctx.beginPath(); ctx.ellipse(x+s*.72,y+s*.3,s*.17,s*.1,.4,0,7); ctx.fill();
  ctx.fillStyle='#ffb7d5';
  ctx.beginPath(); ctx.arc(x+s*.72,y+s*.26,s*.07,0,7); ctx.fill();
}
export function drawQueenCell(ctx,cx,cy,r,hpFrac){
  ctx.fillStyle='rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(cx,cy+r*.95,r*1.15,r*.32,0,0,7); ctx.fill();
  // golden hex comb tower
  for (let row=0;row<3;row++) for (let col=0;col<2;col++){
    const hx=cx+(col-.5)*r*.95+(row%2?r*.24:-r*.24), hy=cy+r*.55-row*r*.72;
    const g=ctx.createRadialGradient(hx-r*.15,hy-r*.15,3,hx,hy,r*.62);
    g.addColorStop(0,'#ffe08a'); g.addColorStop(1,'#e09a1f');
    ctx.fillStyle=g; ctx.beginPath();
    for (let i=0;i<6;i++){ const a=i/6*Math.PI*2+Math.PI/6;
      const px=hx+Math.cos(a)*r*.56, py=hy+Math.sin(a)*r*.56;
      i?ctx.lineTo(px,py):ctx.moveTo(px,py); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#a86a10'; ctx.lineWidth=2.5; ctx.stroke();
  }
  // crown cap + glow
  const glow=ctx.createRadialGradient(cx,cy-r*1.15,2,cx,cy-r*1.15,r*1.1);
  glow.addColorStop(0,'rgba(255,220,120,.8)'); glow.addColorStop(1,'rgba(255,220,120,0)');
  ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(cx,cy-r*1.15,r*1.1,0,7); ctx.fill();
  ctx.fillStyle='#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(cx-r*.5,cy-r*1.02); ctx.lineTo(cx-r*.5,cy-r*1.42); ctx.lineTo(cx-r*.18,cy-r*1.14);
  ctx.lineTo(cx,cy-r*1.55); ctx.lineTo(cx+r*.18,cy-r*1.14); ctx.lineTo(cx+r*.5,cy-r*1.42);
  ctx.lineTo(cx+r*.5,cy-r*1.02); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='#a86a10'; ctx.lineWidth=2; ctx.stroke();
  // hp arc
  ctx.strokeStyle='rgba(0,0,0,.25)'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.arc(cx,cy,r*1.28,Math.PI*.75,Math.PI*2.25); ctx.stroke();
  ctx.strokeStyle='#e09a1f';
  ctx.beginPath(); ctx.arc(cx,cy,r*1.28,Math.PI*.75,Math.PI*(.75+1.5*hpFrac)); ctx.stroke();
}
function wings(ctx,cx,cy,r,angry){
  ctx.save(); ctx.translate(cx,cy);
  for (const dir of [-1,1]){
    ctx.save(); ctx.rotate(dir*(angry?.95:.75));
    const g=ctx.createRadialGradient(dir*r*.5,-r*.5,2,dir*r*.5,-r*.5,r*1.05);
    g.addColorStop(0,'rgba(255,255,255,.92)'); g.addColorStop(1,'rgba(190,225,245,.35)');
    ctx.fillStyle=g; ctx.beginPath();
    ctx.ellipse(dir*r*.72,-r*.55,r*.78,r*.34,dir*-.5,0,7); ctx.fill();
    ctx.strokeStyle='rgba(120,170,200,.6)'; ctx.lineWidth=1.5; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
export function drawBee(ctx,cx,cy,r,cls,opts={}){
  ctx.fillStyle='rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(cx,cy+r*1.02,r*.95,r*.3,0,0,7); ctx.fill();
  wings(ctx,cx,cy-r*.35,r,false);
  // round striped body
  const g=ctx.createRadialGradient(cx-r*.35,cy-r*.45,r*.2,cx,cy,r*1.15);
  g.addColorStop(0,'#ffe9a3'); g.addColorStop(.55,cls.color); g.addColorStop(1,'#d98f16');
  ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(cx,cy,r*.92,r*1.0,0,0,7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx,cy,r*.92,r*1.0,0,0,7); ctx.clip();
  ctx.fillStyle='#3a2a18';
  for (const yy of [.18,.58]) ctx.fillRect(cx-r,cy+r*yy,r*2,r*.3);
  ctx.restore();
  ctx.strokeStyle='rgba(90,55,10,.55)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(cx,cy,r*.92,r*1.0,0,0,7); ctx.stroke();
  // stinger
  ctx.fillStyle='#3a2a18'; ctx.beginPath();
  ctx.moveTo(cx-r*.16,cy+r*.95); ctx.lineTo(cx+r*.16,cy+r*.95); ctx.lineTo(cx,cy+r*1.32);
  ctx.closePath(); ctx.fill();
  // scarf of class colour
  ctx.fillStyle=cls.scarf; rr(ctx,cx-r*.62,cy-r*.52,r*1.24,r*.34,r*.16); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+r*.5,cy-r*.25); ctx.lineTo(cx+r*.95,cy+r*.25);
  ctx.lineTo(cx+r*.45,cy+r*.1); ctx.closePath(); ctx.fill();
  // face
  ctx.fillStyle='#2b1d0e';
  for (const dir of [-1,1]){ ctx.beginPath(); ctx.arc(cx+dir*r*.34,cy-r*.78,r*.11,0,7); ctx.fill(); }
  ctx.fillStyle='#fff';
  for (const dir of [-1,1]){ ctx.beginPath(); ctx.arc(cx+dir*r*.3,cy-r*.83,r*.04,0,7); ctx.fill(); }
  ctx.strokeStyle='#2b1d0e'; ctx.lineWidth=2.4; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(cx,cy-r*.62,r*.2,.25*Math.PI,.75*Math.PI); ctx.stroke();
  ctx.fillStyle='rgba(255,140,140,.55)';
  for (const dir of [-1,1]){ ctx.beginPath(); ctx.arc(cx+dir*r*.58,cy-r*.6,r*.14,0,7); ctx.fill(); }
  // antennae
  ctx.strokeStyle='#3a2a18'; ctx.lineWidth=2.6;
  for (const dir of [-1,1]){
    ctx.beginPath(); ctx.moveTo(cx+dir*r*.25,cy-r*1.0);
    ctx.quadraticCurveTo(cx+dir*r*.55,cy-r*1.45,cx+dir*r*.8,cy-r*1.4); ctx.stroke();
    ctx.fillStyle='#3a2a18'; ctx.beginPath(); ctx.arc(cx+dir*r*.8,cy-r*1.4,r*.1,0,7); ctx.fill();
  }
  if (opts.baskets){ // pollen baskets
    ctx.fillStyle='#ffb703';
    for (const dir of [-1,1]){ ctx.beginPath(); ctx.arc(cx+dir*r*.95,cy+r*.35,r*.3,0,7); ctx.fill();
      ctx.strokeStyle='#c47f02'; ctx.lineWidth=2; ctx.stroke(); }
  }
  if (opts.stunned) drawStars(ctx,cx,cy-r*1.5,r);
}
export function drawWasp(ctx,cx,cy,r,kind,opts={}){
  ctx.fillStyle='rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(cx,cy+r*1.05,r*.9,r*.28,0,0,7); ctx.fill();
  wings(ctx,cx,cy-r*.4,r,true);
  const big = kind.id==='matriarch' || kind.id==='bulwark';
  const g=ctx.createRadialGradient(cx-r*.3,cy-r*.5,r*.2,cx,cy,r*1.2);
  g.addColorStop(0,'#ffb37a'); g.addColorStop(.5,kind.color); g.addColorStop(1,'#7d2d16');
  ctx.fillStyle=g; ctx.beginPath();
  ctx.ellipse(cx,cy,r*(big?.95:.78),r*1.12,0,0,7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx,cy,r*(big?.95:.78),r*1.12,0,0,7); ctx.clip();
  ctx.fillStyle='#2a1408';
  for (const yy of [-.05,.4,.8]) ctx.fillRect(cx-r,cy+r*yy,r*2,r*.24);
  ctx.restore();
  ctx.strokeStyle='rgba(60,20,5,.6)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(cx,cy,r*(big?.95:.78),r*1.12,0,0,7); ctx.stroke();
  // long stinger
  ctx.fillStyle='#2a1408'; ctx.beginPath();
  ctx.moveTo(cx-r*.14,cy+r*1.05); ctx.lineTo(cx+r*.14,cy+r*1.05); ctx.lineTo(cx,cy+r*1.6);
  ctx.closePath(); ctx.fill();
  // angry face
  ctx.fillStyle='#fff';
  for (const dir of [-1,1]){ ctx.beginPath(); ctx.ellipse(cx+dir*r*.32,cy-r*.8,r*.17,r*.13,0,0,7); ctx.fill(); }
  ctx.fillStyle='#c0392b';
  for (const dir of [-1,1]){ ctx.beginPath(); ctx.arc(cx+dir*r*.32,cy-r*.8,r*.08,0,7); ctx.fill(); }
  ctx.strokeStyle='#2a1408'; ctx.lineWidth=3.4; ctx.lineCap='round';
  for (const dir of [-1,1]){
    ctx.beginPath(); ctx.moveTo(cx+dir*r*.52,cy-r*1.08); ctx.lineTo(cx+dir*r*.14,cy-r*.92); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx,cy-r*.38,r*.2,1.2*Math.PI,1.8*Math.PI); ctx.stroke();
  // jagged antennae + horns for the matriarch
  ctx.strokeStyle='#2a1408'; ctx.lineWidth=2.8;
  for (const dir of [-1,1]){
    ctx.beginPath(); ctx.moveTo(cx+dir*r*.22,cy-r*1.12);
    ctx.lineTo(cx+dir*r*.6,cy-r*1.5); ctx.lineTo(cx+dir*r*.42,cy-r*1.62); ctx.stroke();
  }
  if (kind.id==='matriarch'){
    ctx.fillStyle='#5e1f38';
    for (const dir of [-1,1]){ ctx.beginPath();
      ctx.moveTo(cx+dir*r*.55,cy-r*1.05); ctx.lineTo(cx+dir*r*1.15,cy-r*1.7);
      ctx.lineTo(cx+dir*r*.85,cy-r*.95); ctx.closePath(); ctx.fill(); }
  }
  if (opts.stunned) drawStars(ctx,cx,cy-r*1.65,r);
}
function drawStars(ctx,cx,cy,r){
  ctx.fillStyle='#ffd95e'; ctx.strokeStyle='#c47f02'; ctx.lineWidth=1.6;
  for (let i=0;i<3;i++){
    const a=-.7+i*.7, sx=cx+Math.sin(a)*r*.85, sy=cy-Math.cos(a)*r*.22;
    ctx.beginPath();
    for (let k=0;k<10;k++){ const ang=k/10*Math.PI*2-Math.PI/2, rad=k%2?r*.11:r*.26;
      const px=sx+Math.cos(ang)*rad, py=sy+Math.sin(ang)*rad;
      k?ctx.lineTo(px,py):ctx.moveTo(px,py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
export function drawImpact(ctx,cx,cy,r){
  ctx.save(); ctx.translate(cx,cy);
  ctx.fillStyle='rgba(255,214,64,.9)'; ctx.strokeStyle='#e2703a'; ctx.lineWidth=3;
  ctx.beginPath();
  for (let k=0;k<16;k++){ const a=k/16*Math.PI*2, rad=k%2?r*.55:r;
    const px=Math.cos(a)*rad, py=Math.sin(a)*rad;
    k?ctx.lineTo(px,py):ctx.moveTo(px,py); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function drawSwarmCloud(ctx,x1,y1,x2,y2,t){
  ctx.fillStyle='rgba(58,42,24,.85)';
  for (let i=0;i<26;i++){
    const f=i/26, wob=Math.sin(f*9+t)*14;
    const x=x1+(x2-x1)*f, y=y1+(y2-y1)*f - Math.sin(f*Math.PI)*36 + wob*.4;
    ctx.beginPath(); ctx.ellipse(x,y,7,5,f,0,7); ctx.fill();
    ctx.fillStyle='rgba(246,201,69,.9)';
    ctx.beginPath(); ctx.ellipse(x-2,y,3.4,4.4,f,0,7); ctx.fill();
    ctx.fillStyle='rgba(58,42,24,.85)';
  }
}
