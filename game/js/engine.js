// LONGSHADOW engine — pure rules, no drawing. Exact forecast, no dice.
// Verb: TILT THE SUN sets every shadow's direction; WAIT lengthens a unit's
// shadow (x1 -> x2 -> x3); STRIKE cuts every foe standing in the shadow line.
(function (root) {
  'use strict';
  var DIRS = [ // shadow direction by sun position, clockwise from east
    { name: 'E', dx: 1, dy: 0 }, { name: 'SE', dx: 1, dy: 1 },
    { name: 'S', dx: 0, dy: 1 }, { name: 'SW', dx: -1, dy: 1 },
    { name: 'W', dx: -1, dy: 0 }, { name: 'NW', dx: -1, dy: -1 },
    { name: 'N', dx: 0, dy: -1 }, { name: 'NE', dx: 1, dy: -1 }
  ];
  function mult(u) { return Math.min(3, 1 + u.wait); }        // wait 0/1/2 -> x1/x2/x3
  function shadowLen(u) { return 2 + mult(u); }               // x1:3 tiles, x3:5 tiles
  function damage(u) { return u.base * mult(u); }             // base 6, x3 -> 18
  function key(x, y) { return x + ',' + y; }
  function unitAt(st, x, y) {
    for (var i = 0; i < st.units.length; i++) {
      var u = st.units[i];
      if (u.hp > 0 && u.x === x && u.y === y) return u;
    }
    return null;
  }
  function shadowTiles(st, u) {
    var d = DIRS[st.sun], out = [];
    for (var i = 1; i <= shadowLen(u); i++) {
      var x = u.x + d.dx * i, y = u.y + d.dy * i;
      if (x < 0 || y < 0 || x >= st.w || y >= st.h) break;
      if (st.rocks[key(x, y)]) break;
      out.push({ x: x, y: y, dist: i });
    }
    return out;
  }
  function forecast(st, u) {
    var dmg = damage(u), hits = [];
    shadowTiles(st, u).forEach(function (t) {
      var f = unitAt(st, t.x, t.y);
      if (f && f.side === 'foe') hits.push({ foe: f, dmg: dmg, before: f.hp, after: Math.max(0, f.hp - dmg), kill: f.hp - dmg <= 0 });
    });
    return { dmg: dmg, mult: mult(u), hits: hits };
  }
  function moveField(st, u) {
    var seen = {}, out = [], q = [{ x: u.x, y: u.y, c: 0 }];
    seen[key(u.x, u.y)] = 0;
    while (q.length) {
      var cur = q.shift();
      if (cur.c > 0) out.push(cur);
      if (cur.c >= u.move) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var x = cur.x + d[0], y = cur.y + d[1], k = key(x, y);
        if (x < 0 || y < 0 || x >= st.w || y >= st.h || seen[k] !== undefined) return;
        if (st.rocks[k] || unitAt(st, x, y)) return;
        seen[k] = cur.c + 1; q.push({ x: x, y: y, c: cur.c + 1 });
      });
    }
    return out;
  }
  function strike(st, u) {
    var f = forecast(st, u);
    f.hits.forEach(function (h) { h.foe.hp = h.after; });
    u.wait = 0; u.acted = true;
    return f;
  }
  function wait(u) { u.wait = Math.min(2, u.wait + 1); u.acted = true; return mult(u); }
  function tilt(st, step) { st.sun = (st.sun + step + 8) % 8; return DIRS[st.sun]; }
  // Enemy intent: nearest hero or the Sundial, exact damage, shown before end turn.
  function intents(st) {
    return st.units.filter(function (u) { return u.side === 'foe' && u.hp > 0; }).map(function (f) {
      var best = null, bd = 1e9;
      st.units.forEach(function (u) {
        if (u.side !== 'hero' || u.hp <= 0) return;
        var d = Math.abs(u.x - f.x) + Math.abs(u.y - f.y);
        if (d < bd) { bd = d; best = u; }
      });
      var dialD = Math.abs(st.dial.x - f.x) + Math.abs(st.dial.y - f.y);
      if (dialD < bd) return { foe: f, target: 'Sundial', dmg: f.atk, dist: dialD };
      return { foe: f, target: best ? best.name : '—', dmg: f.atk, dist: bd };
    });
  }
  function enemyTurn(st) {
    var log = [];
    intents(st).forEach(function (it) {
      var f = it.foe;
      if (f.hp <= 0) return;
      var tx = it.target === 'Sundial' ? st.dial.x : null, ty = it.target === 'Sundial' ? st.dial.y : null;
      if (tx === null) {
        var t = st.units.filter(function (u) { return u.name === it.target; })[0];
        if (!t) return; tx = t.x; ty = t.y;
      }
      var steps = f.move;
      while (steps-- > 0 && Math.abs(tx - f.x) + Math.abs(ty - f.y) > 1) {
        var nx = f.x + Math.sign(tx - f.x), ny = f.y;
        if (Math.abs(ty - f.y) > Math.abs(tx - f.x)) { nx = f.x; ny = f.y + Math.sign(ty - f.y); }
        if (unitAt(st, nx, ny) || st.rocks[key(nx, ny)] || (nx === st.dial.x && ny === st.dial.y)) break;
        f.x = nx; f.y = ny;
      }
      if (Math.abs(tx - f.x) + Math.abs(ty - f.y) <= 1) {
        if (it.target === 'Sundial') { st.dial.hp = Math.max(0, st.dial.hp - f.atk); log.push(f.name + ' hits Sundial −' + f.atk); }
        else {
          var t2 = st.units.filter(function (u) { return u.name === it.target; })[0];
          if (t2) { t2.hp = Math.max(0, t2.hp - f.atk); log.push(f.name + ' hits ' + t2.name + ' −' + f.atk); }
        }
      }
    });
    st.turn++;
    st.units.forEach(function (u) { u.acted = false; u.moved = false; });
    return log;
  }
  function outcome(st) {
    if (st.dial.hp <= 0) return 'lose';
    if (!st.units.some(function (u) { return u.side === 'hero' && u.hp > 0; })) return 'lose';
    if (!st.units.some(function (u) { return u.side === 'foe' && u.hp > 0; })) return 'win';
    return null;
  }
  var api = { DIRS: DIRS, mult: mult, shadowLen: shadowLen, damage: damage, unitAt: unitAt,
    shadowTiles: shadowTiles, forecast: forecast, moveField: moveField, strike: strike,
    wait: wait, tilt: tilt, intents: intents, enemyTurn: enemyTurn, outcome: outcome };
  root.LS_ENGINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
