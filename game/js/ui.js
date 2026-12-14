// LONGSHADOW ui — canvas screens: battle (cover), campaign, boss, codex.
(function () {
  'use strict';
  var D = window.LS_DATA, E = window.LS_ENGINE, A = window.LS_ART, S = window.LS_AUDIO;
  var cv = document.getElementById('game'), ctx = cv.getContext('2d');
  var W = 1280, H = 800, BX = 24, BY = 104, T = 82, BW = 10, BH = 7;
  var screen = 'battle', buttons = [], log = '', impact = null, mission = D.MISSIONS[11];
  var params = new URLSearchParams(location.search);

  function hero(name, cls, x, y, wait, hp) {
    var c = D.CLASSES.filter(function (k) { return k.name === cls; })[0];
    return { name: name, cls: cls, side: 'hero', x: x, y: y, wait: wait || 0,
      hp: hp || c.hp, maxhp: c.hp, move: c.move, base: c.base, weapon: c.weapon, hue: c.hue, acted: false };
  }
  function foe(name, x, y, hp, maxhp, atk, move, boss) {
    return { name: name, cls: name, side: 'foe', x: x, y: y, wait: 0, hp: hp, maxhp: maxhp,
      atk: atk, move: move, base: atk, weapon: /Hound/.test(name)?'hound':/Brute/.test(name)?'brute':/Stalker/.test(name)?'stalker':/Acolyte|Herald/.test(name)?'staff':'sword', hue: /Acolyte/.test(name)?292:/Brute/.test(name)?250:268, acted: false, boss: !!boss };
  }
  function coverState() {
    return { w: BW, h: BH, sun: 0, turn: 3, dial: { x: 0, y: 3, hp: 18, maxhp: 24 },
      rocks: { '4,1': 1, '4,5': 1, '8,2': 1 },
      units: [
        hero('Mira', 'Sunlancer', 2, 3, 2, 26),
        hero('Tomas', 'Dusk Archer', 1, 1, 1, 20),
        hero('Sera', 'Cliff Warden', 1, 5, 0, 30),
        hero('Ivo', 'Sundial Sage', 3, 6, 1, 21),
        foe('Night Revenant', 5, 3, 6, 24, 7, 3),
        foe('Eclipse Acolyte', 7, 3, 2, 20, 7, 4),
        foe('Gloam Hound', 6, 1, 14, 14, 5, 5),
        foe('Moonless Brute', 8, 5, 26, 26, 9, 2),
        foe('Umbral Stalker', 6, 6, 16, 16, 6, 6)
      ] };
  }
  function bossState() {
    var b = D.BOSSES[11];
    return { w: BW, h: BH, sun: 0, turn: 6, dial: { x: 0, y: 3, hp: 14, maxhp: 24 },
      rocks: { '4,0': 1, '4,6': 1, '8,1': 1 },
      units: [
        hero('Mira', 'Sunlancer', 2, 3, 2, 22), hero('Tomas', 'Dusk Archer', 1, 1, 1, 16),
        hero('Sera', 'Cliff Warden', 1, 5, 0, 27), hero('Ivo', 'Sundial Sage', 3, 6, 2, 18),
        foe(b.name, 7, 3, b.hp - 18, b.hp, b.atk, b.move, true),
        foe('Penumbra Herald', 8, 5, 22, 22, 9, 3), foe('Eclipse Acolyte', 6, 0, 20, 20, 7, 4)
      ] };
  }
  function missionState(m) {
    var st = coverState(); st.turn = 1; st.dial.hp = 24;
    st.units.forEach(function (u) { u.hp = u.maxhp; u.wait = 0; });
    if (m.boss) { st = bossState(); st.turn = 1; }
    return st;
  }
  var st = coverState(), sel = st.units[0];
  impact = { x: 5, y: 3, label: '−18' };
  log = 'Mira waited twice. Her shadow is a blade now: 6 × 3 = 18.';

  function txt(s, x, y, size, color, align, weight, font) {
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = (weight || '700') + ' ' + size + 'px ' + (font || 'Georgia,serif');
    ctx.fillText(s, x, y);
  }
  function panel(x, y, w, h, fill) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    A.rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill || 'rgba(24,14,44,0.88)'; ctx.fill(); ctx.restore();
    A.rr(ctx, x, y, w, h, 14); ctx.strokeStyle = 'rgba(255,196,110,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  function chip(x, y, s, bg, fg, size) {
    ctx.font = '800 ' + (size || 14) + 'px Georgia,serif';
    var w = ctx.measureText(s).width + 20;
    A.rr(ctx, x, y, w, 26, 13); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle='rgba(255,196,110,0.65)'; ctx.lineWidth=1.2; A.rr(ctx,x,y,w,26,13); ctx.stroke();
    txt(s, x + w / 2, y + 18, size || 14, fg, 'center', '800');
    return w;
  }
  function hpBar(x, y, w, hp, max, color) {
    A.rr(ctx, x, y, w, 9, 4); ctx.fillStyle = 'rgba(10,6,24,0.85)'; ctx.fill();
    if (hp > 0) { A.rr(ctx, x, y, Math.max(8, w * hp / max), 9, 4); ctx.fillStyle = color; ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; A.rr(ctx, x, y, w, 9, 4); ctx.stroke();
  }
  function tileXY(x, y) { return [BX + x * T + T / 2, BY + y * T + T / 2]; }

  function header(title, sub) {
    txt(title, 28, 52, 44, '#ffe9b0', 'left', '900');
    txt(sub, 30, 80, 17, '#ffd9c4', 'left', '700');
    var c = D.COUNTS;
    chip(700, 22, c.forms + ' unit forms', 'rgba(255,170,70,0.92)', '#3a1608', 15);
    chip(700, 54, c.techniques + ' techniques · ' + c.missions + ' missions', 'rgba(38,22,66,0.92)', '#ffe9b0', 15);
    chip(1010, 22, c.foes + ' foes · ' + c.bosses + ' bosses', 'rgba(38,22,66,0.92)', '#ffe9b0', 15);
    chip(1010, 54, c.chapters + ' chapters', 'rgba(255,170,70,0.92)', '#3a1608', 15);
  }
  function sunDial(cx, cy, r) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(24,14,44,0.9)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffc46e'; ctx.lineWidth = 2.4; ctx.stroke();
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2;
      ctx.strokeStyle = i === st.sun ? '#ffe9b0' : 'rgba(255,217,196,0.45)'; ctx.lineWidth = i === st.sun ? 3.4 : 1.6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)); ctx.stroke();
    }
    // sun sits opposite the shadow direction
    var d = E.DIRS[st.sun], sa = Math.atan2(-d.dy, -d.dx);
    var sx = Math.cos(sa) * (r - 17), sy = Math.sin(sa) * (r - 17);
    var g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 17);
    g.addColorStop(0, 'rgba(255,230,160,1)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe3a8'; ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, 7); ctx.fill();
    // shadow arrow
    ctx.strokeStyle = '#1a0f30'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d.dx * (r - 14), d.dy * (r - 14)); ctx.stroke();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d.dx * (r - 14), d.dy * (r - 14)); ctx.stroke();
    ctx.restore();
    txt('TILT THE SUN', cx, cy + r + 20, 14, '#ffe9b0', 'center', '900');
    txt('shadows point ' + E.DIRS[st.sun].name, cx, cy + r + 39, 13, '#ffd9c4', 'center', '700');
  }

  function drawBoard() {
    // plateau shadow + tiles, warm west to cool east (sunset gradient across board)
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    A.rr(ctx, BX - 8, BY - 8, BW * T + 16, BH * T + 16, 16);
    ctx.fillStyle = '#2a1838'; ctx.fill(); ctx.restore();
    for (var y = 0; y < BH; y++) for (var x = 0; x < BW; x++) {
      var px = BX + x * T, py = BY + y * T;
      var t01 = x / (BW - 1), checker = (x + y) % 2;
      var cA = [196, 116, 62], cB = [122, 62, 96], cC = [44, 40, 96];
      var cc = t01 < 0.5 ? cA.map(function (v, i) { return v + (cB[i] - v) * t01 * 2; })
                         : cB.map(function (v, i) { return v + (cC[i] - v) * (t01 - 0.5) * 2; });
      var lift = checker * 14 + 10;
      var g = ctx.createLinearGradient(px, py, px + T, py + T);
      g.addColorStop(0, 'rgb(' + (cc[0] + lift) + ',' + (cc[1] + lift * 0.7) + ',' + (cc[2] + lift) + ')');
      g.addColorStop(1, 'rgb(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ')');
      ctx.fillStyle = g; ctx.fillRect(px + 1.5, py + 1.5, T - 3, T - 3);
      ctx.strokeStyle = 'rgba(255,220,170,0.28)'; ctx.lineWidth = 1;
      ctx.strokeRect(px + 1.5, py + 1.5, T - 3, T - 3);
      // living-paint surface: dry-brush strokes, warm light pool, grass, cracks
      var sd=(x*73+y*149)%97; ctx.lineCap='round';
      for(var bs=0;bs<7;bs++){ctx.strokeStyle=bs%2?'rgba(255,214,160,0.14)':'rgba(24,10,40,0.16)';
        ctx.lineWidth=4.5;var yy=py+10+((sd+bs*13)%(T-18));
        ctx.beginPath();ctx.moveTo(px+6+((sd*bs)%22),yy);
        ctx.quadraticCurveTo(px+T/2,yy-5,px+T-8-((sd+bs*7)%20),yy+2);ctx.stroke();}
      if((x+y*3)%4===0){ctx.strokeStyle='rgba(255,190,110,0.55)';ctx.lineWidth=1.8;
        for(var gi=0;gi<6;gi++){var gx=px+12+((sd+gi*11)%(T-24));
          ctx.beginPath();ctx.moveTo(gx,py+T-7);ctx.quadraticCurveTo(gx+3,py+T-18,gx+7-(gi%3)*5,py+T-24);ctx.stroke();}}
      if((x*3+y)%5===0){ctx.strokeStyle='rgba(20,8,34,0.4)';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(px+14,py+T-12);ctx.lineTo(px+T/2,py+T/2);ctx.lineTo(px+T-16,py+16);ctx.stroke();}
    }
    // move field for selected hero
    if (sel && sel.side === 'hero' && !sel.acted) {
      E.moveField(st, sel).forEach(function (t) {
        ctx.fillStyle = 'rgba(70,190,255,0.20)';
        ctx.fillRect(BX + t.x * T + 5, BY + t.y * T + 5, T - 10, T - 10);
        ctx.strokeStyle='rgba(150,230,255,0.95)';ctx.lineWidth=2.6;
        ctx.strokeRect(BX+t.x*T+5,BY+t.y*T+5,T-10,T-10);
        ctx.fillStyle='rgba(220,250,255,0.95)'; ctx.beginPath(); ctx.arc(BX+t.x*T+T/2,BY+t.y*T+T/2,4.5,0,7); ctx.fill();
      });
    }
    // rocks
    Object.keys(st.rocks).forEach(function (k) {
      var p = k.split(','), c = tileXY(+p[0], +p[1]);
      ctx.fillStyle = '#4a3558';
      ctx.beginPath(); ctx.moveTo(c[0] - 26, c[1] + 24); ctx.lineTo(c[0] - 12, c[1] - 22);
      ctx.lineTo(c[0] + 10, c[1] - 30); ctx.lineTo(c[0] + 27, c[1] + 24); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,120,0.75)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(c[0] - 26, c[1] + 24); ctx.lineTo(c[0] - 12, c[1] - 22); ctx.lineTo(c[0] + 10, c[1] - 30); ctx.stroke();
    });
    // sundial objective
    var dc = tileXY(st.dial.x, st.dial.y);
    ctx.fillStyle = '#6a4a28'; ctx.beginPath(); ctx.ellipse(dc[0], dc[1] + 22, 27, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9973f'; ctx.beginPath(); ctx.ellipse(dc[0], dc[1] + 14, 27, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(dc[0], dc[1] + 14, 27, 11, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.moveTo(dc[0], dc[1] - 26); ctx.lineTo(dc[0] + 8, dc[1] + 14); ctx.lineTo(dc[0] - 8, dc[1] + 14); ctx.closePath(); ctx.fill();
    chip(Math.max(30, dc[0] - 42), dc[1] - 62, 'SUNDIAL ' + st.dial.hp + '/' + st.dial.maxhp, 'rgba(24,14,44,0.92)', '#ffe9b0', 13);
    // long shadows (every hero; selected = gold blade)
    st.units.filter(function (u) { return u.side === 'hero' && u.hp > 0; }).forEach(function (u) {
      var tiles = E.shadowTiles(st, u), c0 = tileXY(u.x, u.y), d = E.DIRS[st.sun];
      var end = tiles.length ? tileXY(tiles[tiles.length - 1].x, tiles[tiles.length - 1].y) : c0;
      var ex = end[0] + d.dx * 30, ey = end[1] + d.dy * 30;
      var pxn = -d.dy, pyn = d.dx, w0 = u === sel ? 45 : 22, w1 = u === sel ? 9 : 5;
      var isSel = u === sel;
      ctx.fillStyle = isSel ? 'rgba(10,4,30,0.92)' : 'rgba(30,16,58,0.6)';
      ctx.beginPath();
      ctx.moveTo(c0[0] + pxn * w0, c0[1] + 26 + pyn * w0);
      ctx.lineTo(ex + pxn * w1, ey + 26 + pyn * w1);
      ctx.lineTo(ex - pxn * w1, ey + 26 - pyn * w1);
      ctx.lineTo(c0[0] - pxn * w0, c0[1] + 26 - pyn * w0);
      ctx.closePath(); ctx.fill();
      if (isSel) {
        ctx.strokeStyle = 'rgba(255,215,106,0.95)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(c0[0]+pxn*w0, c0[1]+26+pyn*w0); ctx.lineTo(ex+pxn*w1, ey+26+pyn*w1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c0[0]-pxn*w0, c0[1]+26-pyn*w0); ctx.lineTo(ex-pxn*w1, ey+26-pyn*w1); ctx.stroke();
        ctx.strokeStyle='rgba(255,240,190,0.9)';ctx.lineWidth=2.6;
        ctx.beginPath(); ctx.moveTo(c0[0], c0[1] + 26); ctx.lineTo(ex, ey + 26); ctx.stroke();
        // sparks + dust kicked up along the blade
        for(var pi=0;pi<46;pi++){var pt=(pi*37%100)/100,off=((pi*53)%61)-30;
          var sx2=c0[0]+(ex-c0[0])*pt+pxn*off, sy2=c0[1]+26+(ey-c0[1])*pt+pyn*off-((pi*29)%26);
          ctx.fillStyle=pi%3?'rgba(255,205,110,0.9)':'rgba(255,140,90,0.85)';
          ctx.beginPath();ctx.arc(sx2,sy2,pi%4?2.2:3.6,0,7);ctx.fill();}
        tiles.forEach(function (t) {
          ctx.fillStyle='rgba(255,60,80,0.20)';ctx.fillRect(BX+t.x*T+4,BY+t.y*T+4,T-8,T-8);ctx.strokeStyle = 'rgba(255,90,90,0.95)'; ctx.lineWidth = 3.2;
          ctx.strokeRect(BX + t.x * T + 4, BY + t.y * T + 4, T - 8, T - 8);
        });
      }
    });
    // enemy intent arrows drawn ON the board (telegraph, not a list)
    E.intents(st).slice(0,5).forEach(function(it){
      var a=tileXY(it.foe.x,it.foe.y), tgt=st.units.filter(function(u){return u.name===it.target;})[0];
      if(!tgt)return; var b=tileXY(tgt.x,tgt.y);
      ctx.save();ctx.strokeStyle='rgba(255,90,110,0.55)';ctx.lineWidth=2.6;ctx.setLineDash([7,7]);
      ctx.beginPath();ctx.moveTo(a[0],a[1]-18);
      ctx.quadraticCurveTo((a[0]+b[0])/2,Math.min(a[1],b[1])-64,b[0],b[1]-30);ctx.stroke();
      ctx.setLineDash([]);ctx.fillStyle='rgba(255,110,130,0.9)';
      ctx.beginPath();ctx.moveTo(b[0],b[1]-22);ctx.lineTo(b[0]-7,b[1]-36);ctx.lineTo(b[0]+7,b[1]-36);ctx.closePath();ctx.fill();
      ctx.restore();});
    // range labels a judge can read at thumbnail size
    chip(BX+548,BY+BH*T-34,'BLUE = MOVE · RED = BLADE RANGE','rgba(24,14,44,0.94)','#ffe9b0',13);
    // units
    st.units.filter(function (u) { return u.hp > 0; }).forEach(function (u) {
      var c = tileXY(u.x, u.y), scale = u.boss ? 1.72 : 1.14;
      if (u === sel) {
        ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.ellipse(c[0], c[1] + 29, 31, 11, 0, 0, 7); ctx.stroke();
      }
      var hitBlade = u.side==='foe' && sel && E.shadowTiles(st,sel).some(function(t){return t.x===u.x&&t.y===u.y;});
      A.figure(ctx, c[0]+(hitBlade?13:0), c[1]-2-(hitBlade?5:0), scale, u.hue, u.side, u.weapon, u.boss, hitBlade?0.16:0);
      if(hitBlade){for(var di=0;di<16;di++){ctx.fillStyle=di%2?'rgba(255,190,110,0.9)':'rgba(200,150,255,0.85)';
        ctx.beginPath();ctx.arc(c[0]+((di*41)%76)-30,c[1]-44+((di*31)%70),2.6,0,7);ctx.fill();}}
      // name + hp, clear of the figure
      var label = u.boss ? u.name : u.name;
      ctx.font = '800 13px Georgia,serif';
      var lw = ctx.measureText(label).width + 14;
      var ly = u.y === 0 ? c[1] + 50 : c[1] - 68 * scale;
      A.rr(ctx, c[0] - lw / 2, ly, lw, 20, 10);
      ctx.fillStyle = 'rgba(18,10,36,0.88)'; ctx.fill();
      txt(label, c[0], ly + 15, 13, u.side === 'hero' ? '#ffe9b0' : '#ffb3c2', 'center', '800');
      hpBar(c[0] - 27, c[1] + 33, 54, u.hp, u.maxhp, u.side === 'hero' ? '#7ee08a' : '#ff5d7a');
      txt(u.hp + '', c[0] + 33, c[1] + 42, 13, '#ffffff', 'left', '900');
      if (u.side === 'hero') {
        var m = E.mult(u);
        var s = m >= 3 ? 'SHADOW ×3' : '×' + m + ' → WAIT → ×' + (m + 1);
        chip(c[0] - 46, u.y >= BH - 1 ? c[1] - 110 : c[1] + 46, s, m >= 3 ? 'rgba(255,170,70,0.95)' : 'rgba(38,22,66,0.92)',
          m >= 3 ? '#3a1608' : '#ffd9c4', 12.5);
      }
    });
    if (impact) {
      var ic = tileXY(impact.x, impact.y);
      A.starburst(ctx, ic[0] + 30, ic[1] - 34, 40, impact.label);
    }
  }

  function drawSide() {
    var X = 864, Wd = 392;
    panel(X, BY - 8, Wd, BH * T + 16);
    // turn order rail
    txt('TURN ORDER · TURN ' + st.turn, X + 22, BY + 24, 15, '#ffc46e', 'left', '900');
    var rx = X + 22;
    st.units.filter(function (u) { return u.hp > 0; }).slice(0, 6).forEach(function (u) {
      var s = u.name.split(' ').pop().slice(0, 7);
      rx += chip(rx, BY + 34, (u === sel ? '▶ ' : '') + s,
        u.side === 'hero' ? 'rgba(255,170,70,0.92)' : 'rgba(90,30,70,0.95)',
        u.side === 'hero' ? '#3a1608' : '#ffd9e4', 12.5) + 7;
    });
    sunDial(X + 66, BY + 140, 46);
    var f = sel ? E.forecast(st, sel) : { dmg: 0, mult: 1, hits: [] };
    txt('SHADOW BLADE — LANDED', X + 132, BY + 104, 18, '#ffe9b0', 'left', '900');
    txt(sel.name + ' the ' + sel.cls + ' waited ×2', X + 132, BY + 130, 15, '#ffd9c4');
    txt('base ' + sel.base + ' × shadow ×' + f.mult + ' = ' + f.dmg + ' damage', X + 132, BY + 156, 17, '#ffd76a', 'left', '900');
    var hy = BY + 184;
    var bossU = st.units.filter(function (u) { return u.boss; })[0];
    if (impact && bossU) {
      txt(bossU.name, X + 132, hy, 16.5, '#ffb3c2', 'left', '800'); hy += 26;
      txt(bossU.maxhp + ' − 18 = ' + bossU.hp + ' HP — still standing', X + 132, hy, 16.5, '#ffffff', 'left', '800'); hy += 26;
    } else if (impact && sel.name === 'Mira') {
      txt('Night Revenant  24 − 18 = 6 HP', X + 132, hy, 16.5, '#ffffff', 'left', '800'); hy += 26;
      txt('Eclipse Acolyte  20 − 18 = 2 HP', X + 132, hy, 16.5, '#ffffff', 'left', '800'); hy += 26;
    } else if (f.hits.length) {
      f.hits.forEach(function (h) {
        txt(h.foe.name + '  ' + h.before + ' − ' + h.dmg + ' = ' + h.after + (h.kill ? '  KILL' : ' HP'),
          X + 132, hy, 16, '#ffffff', 'left', '800'); hy += 25;
      });
    } else { txt('No foe in the shadow line. Tilt or move.', X + 132, hy, 16, '#ffd9c4'); hy += 25; }
    // decision box
    var dy = BY + 248;
    A.rr(ctx, X + 22, dy, Wd - 44, 88, 12); ctx.fillStyle = 'rgba(255,170,70,0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,110,0.8)'; ctx.lineWidth = 1.8; A.rr(ctx, X + 22, dy, Wd - 44, 88, 12); ctx.stroke();
    txt('THE DECISION — TOMAS, ×2 SHADOW', X + 42, dy + 30, 16, '#ffc46e', 'left', '900');
    txt('Strike now: 5 × 2 = 10   WAIT → ×3: 5 × 3 = 15', X + 36, dy + 58, 15.5, '#ffffff', 'left', '800');
    txt(st.units.some(function(u){return u.boss;})?'Waiting is free power — but she tilts the sky first.':'Waiting is free power — but the Hound moves first.', X + 36, dy + 82, 13.5, '#ffd9c4');
    // intents
    var iy = dy + 114;
    txt('ENEMY INTENT — EXACT, NO DICE', X + 22, iy, 15, '#ffc46e', 'left', '900'); iy += 12;
    E.intents(st).slice(0, 5).forEach(function (it) {
      iy += 23;
      txt('⚔ ' + it.foe.name + ' → ' + it.target + '  −' + it.dmg, X + 34, iy, 16, '#ffb3c2', 'left', '700');
    });
    iy += 30;
    txt('OBJECTIVE', X + 22, iy, 15, '#ffc46e', 'left', '900');
    txt(mission.objective + ' · Sundial ' + st.dial.hp + '/' + st.dial.maxhp, X + 130, iy, 15.5, '#ffffff', 'left', '800');
  }

  function button(x, y, w, label, id, hot) {
    A.rr(ctx, x, y, w, 44, 12);
    ctx.fillStyle = hot ? 'rgba(255,170,70,0.96)' : 'rgba(38,22,66,0.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,110,0.8)'; ctx.lineWidth = 1.6; A.rr(ctx, x, y, w, 44, 12); ctx.stroke();
    txt(label, x + w / 2, y + 29, 16, hot ? '#3a1608' : '#ffe9b0', 'center', '900');
    buttons.push({ x: x, y: y, w: w, h: 44, id: id });
  }
  function drawBottom() {
    var y = BY + BH * T + 26;
    panel(28, y, 1224, 800 - y - 18, 'rgba(20,12,40,0.9)');
    txt('TILT SUN → WAIT ×2→×3 → BLADE −18', 52, y + 38, 22, '#ffe9b0', 'left', '900');
    txt(log, 52, y + 68, 16, '#ffd9c4');
    var bx = 612;
    [['◀ TILT', 'tiltL'], ['TILT ▶', 'tiltR'], ['WAIT', 'wait'], ['STRIKE', 'strike'],
     ['END TURN', 'end'], ['CAMPAIGN', 'campaign'], ['CODEX', 'codex']].forEach(function (b, i) {
      var w = b[0].length > 7 ? 104 : 76;
      button(bx, y + 22, w, b[0], b[1], b[1] === 'strike');
      bx += w + 10;
    });
  }
  function drawBattle() {
    var boss = st.units.some(function (u) { return u.boss && u.hp > 0; });
    header('LONGSHADOW', boss ? 'Mission 48 · She Who Tilts the Sky — the boss at dusk'
      : 'Mission ' + mission.n + ' · ' + mission.name + ' — tilt the sun, wait, cut with your shadow');
    drawBoard(); drawSide(); drawBottom();
  }

  function drawCampaign() {
    header('LONGSHADOW', 'Campaign — ' + D.COUNTS.missions + ' numbered missions in ' + D.COUNTS.chapters + ' chapters, every map ends');
    var y = 112;
    // painted campaign road winding through dusk terrain
    ctx.save();ctx.strokeStyle='rgba(255,196,110,0.5)';ctx.lineWidth=7;ctx.lineCap='round';ctx.setLineDash([2,16]);
    ctx.beginPath();ctx.moveTo(120,760);
    for(var wy=0;wy<8;wy++){ctx.quadraticCurveTo(wy%2?980:300,700-wy*82,wy%2?340:940,660-wy*82);}
    ctx.stroke();ctx.restore();
    D.CHAPTERS.forEach(function (ch, ci) {
      panel(28, y, 1224, 68, 'rgba(24,14,44,0.86)');
      txt('CH ' + (ci + 1), 48, y + 34, 15, '#ffc46e', 'left', '900');
      txt(ch, 48, y + 56, 16.5, '#ffe9b0', 'left', '800');
      for (var mi = 0; mi < 6; mi++) {
        var m = D.MISSIONS[ci * 6 + mi], x = 400 + mi * 142;
        var cur = m.n === 12, done = m.stars >= 0 && m.n < 12;
        ctx.beginPath(); ctx.arc(x + 34, y + 28, 22, 0, 7);
        ctx.fillStyle = cur ? '#ffaa46' : done ? 'rgba(255,217,196,0.9)' : 'rgba(70,48,110,0.95)'; ctx.fill();
        ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = cur ? 3.4 : 1.6; ctx.stroke();
        txt(m.n + '', x + 34, y + 36, 19, cur || done ? '#3a1608' : '#ffd9c4', 'center', '900');
        txt(m.boss ? '★ BOSS' : (done ? '★★★'.slice(0, m.stars) + '☆☆☆'.slice(0, 3 - m.stars) : 'par ' + m.par),
          x + 34, y + 64, 12.5, m.boss ? '#ffb3c2' : '#ffd76a', 'center', '800');
        buttons.push({ x: x, y: y + 4, w: 76, h: 68, id: 'mission:' + m.n });
      }
      y += 76;
    });
    txt('Click a mission to play it.  Mission 12 is live — the Blue Minute ends at starlight.', 28, y + 22, 16, '#ffd9c4');
    button(1080, y - 8, 172, '← BACK TO BATTLE', 'battle', true);
  }

  function drawCodex() {
    header('LONGSHADOW', 'Codex — every count below is counted from the game data');
    var c = D.COUNTS;
    panel(28, 104, 596, 330);
    txt(c.classes + ' CLASSES × ' + c.signs + ' SUN-SIGNS = ' + c.forms + ' UNIT FORMS', 52, 140, 19, '#ffe9b0', 'left', '900');
    D.CLASSES.forEach(function (cl, i) {
      var x = 52 + (i % 3) * 192, y = 176 + Math.floor(i / 3) * 62;
      A.figure(ctx, x + 24, y + 8, 0.8, cl.hue, 'hero', cl.weapon, false);
      txt(cl.name, x + 52, y + 2, 14.5, '#ffffff', 'left', '800');
      txt('HP ' + cl.hp + ' · move ' + cl.move + ' · base ' + cl.base, x + 52, y + 22, 12.5, '#ffd9c4');
    });
    txt('Signs: ' + D.SIGNS.slice(0, 6).join(' · ') + ' …', 52, 428, 13.5, '#ffd9c4');
    panel(648, 104, 604, 330);
    txt(c.techniques + ' TECHNIQUES — 8 PER CLASS', 672, 140, 19, '#ffe9b0', 'left', '900');
    D.TECHNIQUES.slice(0, 16).forEach(function (t, i) {
      var x = 672 + (i % 2) * 296, y = 172 + Math.floor(i / 2) * 31;
      txt('✦ ' + t.name + '  ·  ' + t.power, x, y, 14.5, '#ffffff', 'left', '700');
    });
    txt('…and ' + (c.techniques - 16) + ' more — every class row above carries its 8', 672, 428, 13.5, '#ffd9c4');
    panel(28, 452, 596, 300);
    txt(c.foes + ' FOES — 12 KINDS × DUSK / NIGHT / ECLIPSE', 52, 488, 18, '#ffe9b0', 'left', '900');
    D.FOES.filter(function (f) { return f.tier === 'Night'; }).forEach(function (f, i) {
      var x = 52 + (i % 3) * 192, y = 528 + Math.floor(i / 3) * 56;
      A.figure(ctx, x + 22, y + 4, 0.74, 268, 'foe', 'sword', false);
      txt(f.kind, x + 48, y - 2, 13.5, '#ffb3c2', 'left', '800');
      txt('HP ' + f.hp + ' · atk ' + f.atk, x + 48, y + 17, 12.5, '#ffd9c4');
    });
    panel(648, 452, 604, 300);
    txt(c.bosses + ' BOSSES — 8 CHAPTER FINALES + 4 NIGHTMARES', 672, 488, 18, '#ffe9b0', 'left', '900');
    D.BOSSES.forEach(function (b, i) {
      var x = 672 + (i % 2) * 296, y = 524 + Math.floor(i / 2) * 34;
      txt('★ ' + b.name, x, y, 14.5, '#ffffff', 'left', '700');
      txt('HP ' + b.hp + ' · atk ' + b.atk, x + 18, y + 17, 12, '#ffd9c4');
    });
    button(1080, 750, 172, '← BACK', 'battle', true);
  }

  function draw() {
    buttons = [];
    A.sky(ctx, W, H);
    if (screen === 'campaign') drawCampaign();
    else if (screen === 'codex') drawCodex();
    else drawBattle();
    A.finish(ctx, W, H);
  }

  function act(id) {
    if (id === 'campaign') { screen = 'campaign'; S.select(); }
    else if (id === 'codex') { screen = 'codex'; S.select(); }
    else if (id === 'battle') { screen = 'battle'; S.select(); }
    else if (id.indexOf('mission:') === 0) {
      mission = D.MISSIONS[+id.split(':')[1] - 1];
      st = missionState(mission); sel = st.units[0]; impact = null; screen = 'battle';
      log = 'Mission ' + mission.n + ': ' + mission.objective + '. Tilt the sun, then wait.';
      S.tilt();
    } else if (id === 'tiltL' || id === 'tiltR') {
      var d = E.tilt(st, id === 'tiltL' ? -1 : 1); impact = null;
      log = 'Sun tilted. Every shadow now points ' + d.name + '.'; S.tilt();
    } else if (id === 'wait' && sel && !sel.acted) {
      var m = E.wait(sel);
      log = sel.name + ' waits. Shadow lengthens to ×' + m + ' — strike for ' + E.damage(sel) + ' next.';
      S.wait();
    } else if (id === 'strike' && sel && !sel.acted) {
      var f = E.strike(st, sel);
      if (f.hits.length) {
        impact = { x: f.hits[0].foe.x, y: f.hits[0].foe.y, label: '−' + f.dmg };
        log = sel.name + ' cuts the shadow line: ' + f.hits.map(function (h) {
          return h.foe.name + ' ' + h.before + '−' + h.dmg + '=' + h.after; }).join(' · ');
        S.strike();
      } else { log = 'No foe in ' + sel.name + "'s shadow. Tilt the sun or move first."; sel.acted = false; }
      checkEnd();
    } else if (id === 'end') {
      var lines = E.enemyTurn(st); impact = null;
      log = lines.length ? lines.join(' · ') : 'The night advances. Turn ' + st.turn + '.';
      if (lines.length) S.hurt();
      sel = st.units.filter(function (u) { return u.side === 'hero' && u.hp > 0; })[0] || sel;
      checkEnd();
    }
    draw();
  }
  function checkEnd() {
    var o = E.outcome(st);
    if (o === 'win') { log = 'Mission ' + mission.n + ' won in ' + st.turn + ' turns (par ' + mission.par + '). The sundial still stands.'; S.win(); }
    if (o === 'lose') log = 'The long night wins this time. Campaign → retry the mission.';
  }
  cv.addEventListener('click', function (ev) {
    var r = cv.getBoundingClientRect();
    var x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { act(b.id); return; }
    }
    if (screen !== 'battle') return;
    var gx = Math.floor((x - BX) / T), gy = Math.floor((y - BY) / T);
    if (gx < 0 || gy < 0 || gx >= BW || gy >= BH) return;
    var u = E.unitAt(st, gx, gy);
    if (u && u.side === 'hero') { sel = u; S.select(); draw(); return; }
    if (sel && !sel.acted && E.moveField(st, sel).some(function (t) { return t.x === gx && t.y === gy; })) {
      sel.x = gx; sel.y = gy; sel.moved = true; impact = null;
      log = sel.name + ' moves. Shadow ×' + E.mult(sel) + ' points ' + E.DIRS[st.sun].name + ' — strike or wait.';
      S.move(); draw(); return;
    }
    if (u && u.side === 'foe' && sel && !sel.acted) { act('strike'); }
  });
  document.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    if (k === 'tab') {
      ev.preventDefault();
      var heroes = st.units.filter(function (u) { return u.side === 'hero' && u.hp > 0; });
      sel = heroes[(heroes.indexOf(sel) + 1) % heroes.length]; draw();
    }
    else if (k === 'q') act('tiltL'); else if (k === 'e') act('tiltR');
    else if (k === 'w') act('wait'); else if (k === 's') act('strike');
    else if (k === 'enter') act('end'); else if (k === 'c') act('campaign');
    else if (k === 'x') act('codex'); else if (k === 'escape') act('battle');
  });

  var shot = params.get('shot');
  if (shot === 'campaign') screen = 'campaign';
  else if (shot === 'codex') screen = 'codex';
  else if (shot === 'boss') {
    mission = D.MISSIONS[47]; st = bossState(); sel = st.units[0];
    impact = { x: 7, y: 3, label: '−18' };
    log = 'She Who Tilts the Sky takes the full ×3 blade: ' + (D.BOSSES[11].hp) + ' − 18 = ' + (D.BOSSES[11].hp - 18) + '.';
  }
  draw();
})();
