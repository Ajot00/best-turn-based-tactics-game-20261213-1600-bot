// LONGSHADOW data — every headline count is generated here and counted, never typed twice.
(function (root) {
  'use strict';
  var CLASSES = [
    { name: 'Sunlancer', weapon: 'lance', hp: 26, move: 4, base: 6, hue: 42 },
    { name: 'Dusk Archer', weapon: 'bow', hp: 20, move: 4, base: 5, hue: 18 },
    { name: 'Cliff Warden', weapon: 'shield', hp: 34, move: 3, base: 5, hue: 210 },
    { name: 'Gloam Runner', weapon: 'daggers', hp: 22, move: 6, base: 5, hue: 275 },
    { name: 'Sundial Sage', weapon: 'staff', hp: 21, move: 3, base: 7, hue: 48 },
    { name: 'Umbra Knight', weapon: 'sword', hp: 30, move: 4, base: 6, hue: 255 },
    { name: 'Horizon Scout', weapon: 'spear', hp: 23, move: 5, base: 5, hue: 150 },
    { name: 'Eclipse Oracle', weapon: 'orb', hp: 19, move: 3, base: 8, hue: 320 },
    { name: 'Stone Shepherd', weapon: 'crook', hp: 28, move: 3, base: 5, hue: 95 },
    { name: 'Night Cartographer', weapon: 'compass', hp: 22, move: 5, base: 6, hue: 190 },
    { name: 'Solar Duelist', weapon: 'rapier', hp: 24, move: 5, base: 6, hue: 8 },
    { name: 'Twilight Smith', weapon: 'hammer', hp: 32, move: 3, base: 7, hue: 28 }
  ];
  var SIGNS = ['First Light', 'Long Noon', 'Amber Hour', 'Red Descent', 'Blue Minute',
    'Last Ray', 'Star Rise', 'Moon Edge', 'Deep Gloam', 'False Dawn', 'Zenith', 'Nadir'];
  // 12 classes x 12 sun-signs = 144 unit forms, each with its own derived stats.
  var FORMS = [];
  CLASSES.forEach(function (c, ci) {
    SIGNS.forEach(function (s, si) {
      FORMS.push({
        name: s + ' ' + c.name, cls: c.name, sign: s, weapon: c.weapon,
        hp: c.hp + ((ci + si) % 5) - 2, move: c.move + (si % 3 === 0 ? 1 : 0),
        base: c.base + (si % 4 === 3 ? 1 : 0), hue: (c.hue + si * 7) % 360
      });
    });
  });
  var TECH_VERBS = ['Shadow Cut', 'Dusk Step', 'Sun Tilt', 'Long Reach', 'Umbra Guard',
    'Last-Light Surge', 'Eclipse Feint', 'Horizon Mark'];
  // 12 classes x 8 techniques = 96.
  var TECHNIQUES = [];
  CLASSES.forEach(function (c, ci) {
    TECH_VERBS.forEach(function (v, vi) {
      TECHNIQUES.push({ name: c.name.split(' ').pop() + ' ' + v, cls: c.name,
        power: 3 + ((ci * 3 + vi * 2) % 9), waitBonus: vi % 3 });
    });
  });
  var FOE_KINDS = [
    { name: 'Gloam Hound', hp: 14, move: 5, atk: 5 }, { name: 'Night Revenant', hp: 20, move: 3, atk: 7 },
    { name: 'Umbral Stalker', hp: 16, move: 6, atk: 6 }, { name: 'Cinderless Wraith', hp: 15, move: 4, atk: 6 },
    { name: 'Hollow Astronomer', hp: 18, move: 3, atk: 8 }, { name: 'Starved Shade', hp: 12, move: 5, atk: 5 },
    { name: 'Moonless Brute', hp: 26, move: 2, atk: 9 }, { name: 'Eclipse Acolyte', hp: 17, move: 4, atk: 7 },
    { name: 'Void Cartographer', hp: 19, move: 4, atk: 7 }, { name: 'Dusk Collector', hp: 21, move: 3, atk: 8 },
    { name: 'Silhouette Duelist', hp: 18, move: 5, atk: 8 }, { name: 'Penumbra Herald', hp: 22, move: 3, atk: 9 }
  ];
  var TIERS = ['Dusk', 'Night', 'Eclipse'];
  // 12 kinds x 3 tiers = 36 foes.
  var FOES = [];
  FOE_KINDS.forEach(function (k) {
    TIERS.forEach(function (t, ti) {
      FOES.push({ name: t + ' ' + k.name, kind: k.name, tier: t,
        hp: k.hp + ti * 6, move: k.move, atk: k.atk + ti * 2 });
    });
  });
  var BOSSES = ['The Umbral Colossus', 'Mother of the Long Night', 'The Sun-Eater',
    'Vesper, First Shadow', 'The Nadir King', 'Saint of the Last Ray', 'The Horizon Thief',
    'Nocturne the Unlit', 'The Penumbra Twins', 'Old Man Eclipse', 'The Gloam Architect',
    'She Who Tilts the Sky'].map(function (n, i) {
    return { name: n, hp: 64 + i * 9, move: 2 + (i % 3), atk: 10 + i };
  });
  var CHAPTERS = ['The Cliff of First Shadows', 'Amber Hour', 'The Sundial Road',
    'Blue Minute', 'The Long Descent', 'Star Rise', 'Moonless Country', 'She Who Tilts the Sky'];
  var MISSION_NAMES = [
    ['Shadows at Breakfast', 'The Low Sun', 'First Long Blade', 'Hounds of Gloam', 'Hold the Dial', 'Dusk Exam'],
    ['Amber Ambush', 'The Tilted Field', 'Wait for It', 'Two Shadows, One Line', 'The Collector Calls', 'Hour of Teeth'],
    ['Road of Sundials', 'Cartographer War', 'The Long Way East', 'Penumbra Toll', 'Noon Is a Lie', 'Dialbreaker'],
    ['Blue Minute', 'Sixty Seconds of Dark', 'The Quiet Line', 'Stalkers in Rows', 'Hold Till Starlight', 'Minute King'],
    ['The Long Descent', 'Cliffside Requiem', 'Shadows Downhill', 'The Brute Stair', 'Last Ray Outpost', 'Descent Warden'],
    ['Star Rise', 'First Star, First Cut', 'The Astronomer', 'Night Rows', 'Eclipse Acolytes', 'Herald of Penumbra'],
    ['Moonless Country', 'No Moon, No Mercy', 'The Silhouette Duel', 'Void Maps', 'Collector of Dusks', 'Nadir Gate'],
    ['The Sky Tilts', 'Vesper Returns', 'Sun-Eater Road', 'The Twins at Dusk', 'Architect of Gloam', 'She Who Tilts the Sky']
  ];
  // 8 chapters x 6 missions = 48, each numbered, each with an objective that ends.
  var MISSIONS = [];
  CHAPTERS.forEach(function (ch, ci) {
    MISSION_NAMES[ci].forEach(function (n, mi) {
      var idx = ci * 6 + mi;
      MISSIONS.push({
        n: idx + 1, chapter: ci + 1, chapterName: ch, name: n,
        objective: idx % 3 === 0 ? 'Defeat every foe' : idx % 3 === 1 ? 'Keep the Sundial standing' : 'Defeat the marked foe',
        foes: 4 + Math.floor(idx / 6), par: 5 + Math.floor(idx / 4),
        boss: mi === 5 ? BOSSES[ci].name : null,
        stars: idx < 11 ? 3 - (idx % 2) : idx === 11 ? 0 : -1
      });
    });
  });
  var COUNTS = {
    classes: CLASSES.length, signs: SIGNS.length, forms: FORMS.length,
    techniques: TECHNIQUES.length, foes: FOES.length, bosses: BOSSES.length,
    missions: MISSIONS.length, chapters: CHAPTERS.length
  };
  var api = { CLASSES: CLASSES, SIGNS: SIGNS, FORMS: FORMS, TECHNIQUES: TECHNIQUES,
    FOES: FOES, BOSSES: BOSSES, CHAPTERS: CHAPTERS, MISSIONS: MISSIONS, COUNTS: COUNTS };
  root.LS_DATA = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
