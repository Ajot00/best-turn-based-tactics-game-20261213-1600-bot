// LONGSHADOW art — painterly canvas: layered dusk sky, cliff plateau, grain,
// vignette, rim light. No image assets; every figure is drawn from shapes.
(function (root) {
  'use strict';
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  var grain = null;
  function makeGrain() {
    grain = document.createElement('canvas'); grain.width = grain.height = 256;
    var g = grain.getContext('2d'), img = g.createImageData(256, 256);
    var seed = 1234567;
    for (var i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var v = 200 + (seed % 55);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
  }
  function sky(ctx, W, H) {
    var gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1b1440'); gr.addColorStop(0.42, '#4a2358');
    gr.addColorStop(0.72, '#9c3d54'); gr.addColorStop(1, '#e07b3f');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // low sun glow, west
    var sun = ctx.createRadialGradient(120, 300, 10, 120, 300, 520);
    sun.addColorStop(0, 'rgba(255,214,140,0.95)'); sun.addColorStop(0.18, 'rgba(255,160,80,0.55)');
    sun.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe3a8'; ctx.beginPath(); ctx.arc(120, 300, 34, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,200,0.9)'; ctx.beginPath(); ctx.arc(120, 300, 24, 0, 7); ctx.fill();
    // mesa silhouettes, three rim-lit layers
    var layers = [
      { y: 470, c: 'rgba(58,32,74,0.75)', rim: 'rgba(255,170,110,0.5)' },
      { y: 560, c: 'rgba(40,22,56,0.88)', rim: 'rgba(255,150,90,0.4)' },
      { y: 680, c: 'rgba(24,14,38,0.96)', rim: 'rgba(255,130,80,0.3)' }
    ];
    layers.forEach(function (L, li) {
      ctx.beginPath(); ctx.moveTo(0, H);
      var pts = [[0, L.y + 40], [180, L.y], [420, L.y + 26], [700, L.y - 14], [980, L.y + 30], [1280, L.y - 6]];
      pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = L.c; ctx.fill();
      ctx.beginPath(); pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.strokeStyle = L.rim; ctx.lineWidth = 2; ctx.stroke();
    });
    // sun rays raking across the painting
    ctx.save(); ctx.translate(120,300);
    for(var ri=0;ri<9;ri++){var ra=-0.9+ri*0.22;ctx.fillStyle='rgba(255,190,110,'+(0.05+ (ri%3)*0.025)+')';
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(ra)*1250,Math.sin(ra)*1250);
      ctx.lineTo(Math.cos(ra+0.07)*1250,Math.sin(ra+0.07)*1250);ctx.closePath();ctx.fill();}
    ctx.restore();
    // painterly brush clouds: stacked translucent strokes
    var clouds=[[300,86,340],[760,60,420],[1080,120,300],[520,150,260]];
    clouds.forEach(function(c,ci){for(var i=0;i<26;i++){var yy=c[1]+((i*37)%44)-22,xx=c[0]+((i*53)%c[2])-c[2]/2;
      ctx.strokeStyle=i%3?'rgba(255,170,140,0.20)':'rgba(120,70,150,0.28)';ctx.lineWidth=7-(i%4);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+46,yy-7,xx+96,yy+2);ctx.stroke();}});
    // birds fleeing the dusk
    ctx.strokeStyle='rgba(20,10,36,0.85)';ctx.lineWidth=2.6;ctx.lineCap='round';
    [[430,120],[486,98],[548,128],[920,84],[978,106]].forEach(function(b){
      ctx.beginPath();ctx.moveTo(b[0]-13,b[1]);ctx.quadraticCurveTo(b[0]-4,b[1]-8,b[0],b[1]);
      ctx.quadraticCurveTo(b[0]+5,b[1]-8,b[0]+14,b[1]-2);ctx.stroke();});
    // early stars up top
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    var s = 999;
    for (var i = 0; i < 90; i++) {
      s = (s * 1103515245 + 12345) % 2147483648;
      var x = s % W, y = (s >> 8) % 210;
      ctx.globalAlpha = 0.25 + (s % 60) / 100;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  function finish(ctx, W, H) {
    if (!grain) makeGrain();
    ctx.save(); ctx.globalAlpha = 0.5;
    for (var x = 0; x < W; x += 256) for (var y = 0; y < H; y += 256) ctx.drawImage(grain, x, y);
    ctx.restore();
    var v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,20,0.55)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  // A cloaked figure, ~82% of a 74px tile. side hero = warm rim, foe = horned dark.
  function figure(ctx, cx, cy, s, hue, side, weapon, boss, lean) {
    var dark = side === 'foe';
    var cloak = dark ? 'hsl(' + hue + ',38%,16%)' : 'hsl(' + hue + ',55%,34%)';
    var cloak2 = dark ? 'hsl(' + hue + ',45%,26%)' : 'hsl(' + hue + ',65%,48%)';
    var rim = dark ? 'rgba(190,120,255,0.95)' : 'rgba(255,205,120,0.98)';
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(lean||0); ctx.scale(s, s);
    // ground shadow ellipse
    ctx.fillStyle = 'rgba(10,6,24,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 30, 24, 7, 0, 0, 7); ctx.fill();
    if(weapon==='hound'){ // four-legged gloom hound, lunging
      ctx.fillStyle='#170b2c';ctx.beginPath();ctx.ellipse(0,8,30,15,0,0,7);ctx.fill();
      ctx.strokeStyle='rgba(190,120,255,0.95)';ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(-28,2);ctx.quadraticCurveTo(0,-10,26,0);ctx.stroke();
      ctx.fillStyle='#1e0f38';ctx.beginPath();ctx.arc(28,-4,13,0,7);ctx.fill();
      ctx.beginPath();ctx.moveTo(36,-2);ctx.lineTo(50,3);ctx.lineTo(36,8);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#d9c8ff';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(20,-14);ctx.quadraticCurveTo(14,-26,20,-32);ctx.stroke();
      ctx.beginPath();ctx.moveTo(30,-15);ctx.quadraticCurveTo(30,-28,38,-32);ctx.stroke();
      ctx.fillStyle='#ff5d7a';ctx.beginPath();ctx.arc(31,-6,2.2,0,7);ctx.fill();
      ctx.strokeStyle='#170b2c';ctx.lineWidth=7;ctx.lineCap='round';
      [[-20,18,-26,34],[-8,20,-4,35],[14,20,20,34],[24,16,34,30]].forEach(function(l){
        ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(l[2],l[3]);ctx.stroke();});
      ctx.strokeStyle='rgba(190,120,255,0.9)';ctx.lineWidth=3.4;
      ctx.beginPath();ctx.moveTo(-29,4);ctx.quadraticCurveTo(-44,-6,-42,-20);ctx.stroke();
      ctx.restore();return;}
    if(weapon==='brute'){ctx.scale(1.34,1.12);} // moonless brute: wider, heavier
    if(weapon==='stalker'){ctx.scale(0.78,1.16);} // umbral stalker: tall and thin
    // cloak body (tapered, shaded left-to-right)
    var bg = ctx.createLinearGradient(-20, 0, 22, 0);
    bg.addColorStop(0, cloak2); bg.addColorStop(0.55, cloak); bg.addColorStop(1, dark ? '#0c0618' : 'hsl(' + hue + ',50%,20%)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -32); ctx.quadraticCurveTo(23, -26, 25, 6);
    ctx.quadraticCurveTo(26, 24, 18, 32); ctx.lineTo(-18, 32);
    ctx.quadraticCurveTo(-26, 22, -24, 2); ctx.quadraticCurveTo(-22, -26, 0, -32);
    ctx.closePath(); ctx.fill();
    // visible brush strokes on the cloak (living paint, not flat fill)
    ctx.save();ctx.clip();ctx.lineCap='round';
    for(var bi=0;bi<14;bi++){ctx.strokeStyle=bi%2?'rgba(255,220,170,0.13)':'rgba(0,0,0,0.20)';
      ctx.lineWidth=3.4;var bx=-20+((bi*29)%40);ctx.beginPath();ctx.moveTo(bx,-26+((bi*17)%20));
      ctx.quadraticCurveTo(bx+5,2,bx-3,30);ctx.stroke();}
    ctx.restore();
    // rim light on sun side (west edge)
    ctx.strokeStyle = rim; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -29); ctx.quadraticCurveTo(-19, -20, -20, 4);
    ctx.quadraticCurveTo(-20, 20, -14, 30); ctx.stroke();
    // sash / belt
    ctx.fillStyle = dark ? 'rgba(150,90,220,0.85)' : 'rgba(255,196,90,0.92)';
    ctx.fillRect(-17, 8, 34, 5);
    if (!dark) { // pointed hood breaks the pin silhouette
      ctx.fillStyle = cloak2;
      ctx.beginPath(); ctx.moveTo(-13, -34); ctx.quadraticCurveTo(-2, -58, 9, -40);
      ctx.quadraticCurveTo(2, -34, -13, -34); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rim; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-13, -34); ctx.quadraticCurveTo(-2, -58, 9, -40); ctx.stroke();
    }
    // hood + face
    ctx.fillStyle = dark ? '#150b28' : 'hsl(' + hue + ',45%,24%)';
    ctx.beginPath(); ctx.arc(0, -28, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -28, 15, Math.PI * 0.75, Math.PI * 1.55); ctx.stroke();
    ctx.fillStyle = dark ? '#241040' : '#f2c79b';
    ctx.beginPath(); ctx.arc(1.5, -26.5, 9.6, 0, 7); ctx.fill();
    if (dark) { // horns + glowing eyes
      ctx.strokeStyle = '#d9c8ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-9, -36); ctx.quadraticCurveTo(-18, -46, -13, -54); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -36); ctx.quadraticCurveTo(19, -46, 14, -54); ctx.stroke();
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath(); ctx.arc(-2.5, -26, 1.9, 0, 7); ctx.arc(6, -26, 1.9, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#2a1a12';
      ctx.beginPath(); ctx.arc(-1.5, -26, 1.5, 0, 7); ctx.arc(5.5, -26, 1.5, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,20,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(2, -21.5, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.strokeStyle = cloak2; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(-24, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -12); ctx.lineTo(23, 8); ctx.stroke();
    // weapon, east side
    ctx.strokeStyle = dark ? '#cbb6ff' : '#ffe9b0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    if (weapon === 'bow') { ctx.arc(20, -8, 17, -1.25, 1.25); ctx.stroke(); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(24.5, -24); ctx.lineTo(24.5, 8); ctx.stroke(); }
    else if (weapon === 'shield') { ctx.fillStyle = cloak2; rr(ctx, 12, -16, 17, 30, 6); ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2; rr(ctx, 12, -16, 17, 30, 6); ctx.stroke(); }
    else if (weapon === 'staff' || weapon === 'orb' || weapon === 'crook') {
      ctx.moveTo(19, 26); ctx.lineTo(19, -34); ctx.stroke();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(19, -38, 6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,215,106,0.35)'; ctx.beginPath(); ctx.arc(19, -38, 11, 0, 7); ctx.fill();
    } else if (weapon === 'hammer') { ctx.moveTo(16, 24); ctx.lineTo(24, -20); ctx.stroke(); ctx.fillStyle = '#e8ddc8'; ctx.fillRect(15, -32, 19, 13); }
    else { ctx.moveTo(15, 20); ctx.lineTo(27, -30); ctx.stroke(); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(27, -38); ctx.lineTo(31, -27); ctx.lineTo(23, -27); ctx.closePath(); ctx.fill(); }
    if (boss) { // aura ring
      ctx.strokeStyle = 'rgba(190,120,255,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 4, 34, 44, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
  }
  function starburst(ctx, cx, cy, r, label) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(255,190,60,0.95)';
    ctx.beginPath();
    for (var i = 0; i < 24; i++) {
      var a = i / 24 * Math.PI * 2, rad = i % 2 ? r * 0.55 : r;
      var x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff2c0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#5a1408'; ctx.font = '900 30px Georgia,serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }
  root.LS_ART = { rr: rr, sky: sky, finish: finish, figure: figure, starburst: starburst };
})(window);
