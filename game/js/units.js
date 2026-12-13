// BELLWARD unit roster: 4 named wardens, 8 wraith kinds, camp upgrades.
// Every number the HUD, forecast and screenshots show comes from here.
export const WARDENS = [
  { id:'mara', name:'Mara', role:'Lancer', hp:22, move:5, dmg:7, range:[1,2], color:'#2dd4bf', dark:'#0f766e',
    weapon:'Spear', note:'Spear hits through the tile in front. Pushes on hit.', push:true },
  { id:'tobin', name:'Tobin', role:'Crossbowman', hp:16, move:4, dmg:7, range:[2,4], color:'#38bdf8', dark:'#0369a1',
    weapon:'Bolt', note:'Bolt range 2-4. +2 damage from high ground. Cannot fire adjacent.', ranged:true },
  { id:'sef', name:'Sef', role:'Bellkeeper', hp:20, move:4, dmg:5, range:[1,1], color:'#facc15', dark:'#a16207',
    weapon:'Mace', note:'Heals an adjacent ally for 6. Rings the bell at radius 3.', healer:true, ringRadius:3 },
  { id:'wren', name:'Wren', role:'Runner', hp:15, move:7, dmg:5, range:[1,1], color:'#a78bfa', dark:'#6d28d9',
    weapon:'Dagger', note:'Move 7, ignores forest cost. Swaps places with an ally.', swift:true },
];
export const WRAITHS = {
  hound:  { name:'Ash Hound',    hp:10, move:5, dmg:4, range:[1,1], color:'#c4b5fd', bellDmg:3, note:'Fast melee hunter.' },
  archer: { name:'Cinder Archer',hp:9,  move:3, dmg:5, range:[2,3], color:'#f0abfc', bellDmg:4, ranged:true, note:'Shoots from range 2-3.' },
  eater:  { name:'Bell-Eater',   hp:20, move:2, dmg:3, range:[1,1], color:'#e879f9', bellDmg:6, note:'Slow. Huge bell damage. Ignores wardens.' },
  wisp:   { name:'Smoke Wisp',   hp:7,  move:5, dmg:3, range:[1,1], color:'#94a3b8', bellDmg:2, flies:true, note:'Flies over water and walls.' },
  brute:  { name:'Rust Brute',   hp:24, move:3, dmg:6, range:[1,1], color:'#fb7185', bellDmg:5, armor:2, pushImmune:true, note:'Armored -2. Cannot be pushed.' },
  piper:  { name:'Grave Piper',  hp:14, move:3, dmg:3, range:[1,2], color:'#fda4af', bellDmg:3, buffs:true, note:'Wraiths near it deal +2 damage.' },
  imp:    { name:'Ember Imp',    hp:6,  move:4, dmg:3, range:[1,1], color:'#fbbf24', bellDmg:3, explodes:true, note:'Explodes on death: 4 damage around it.' },
  cantor: { name:'Hollow Cantor',hp:34, move:3, dmg:7, range:[1,2], color:'#f43f5e', bellDmg:7, boss:true, note:'Boss. Tolls a counter-bell that stuns wardens.' },
};
export const UPGRADES = [
  { id:'boots',  name:'Dusk Boots',    cost:30, note:'Every warden +1 move', before:'Move 4-7', after:'Move 5-8' },
  { id:'wide',   name:'Wide Clapper',  cost:40, note:'RING radius +1 for everyone', before:'Radius 2-3', after:'Radius 3-4' },
  { id:'salve',  name:'Second Salve',  cost:25, note:'Sef heals 9 instead of 6', before:'Heal 6', after:'Heal 9' },
  { id:'plate',  name:'Bell Plate',    cost:35, note:'Bell +8 max HP every mission', before:'Bell 24 HP', after:'Bell 32 HP' },
  { id:'edge',   name:'Honed Edges',   cost:45, note:'Every warden +1 damage', before:'Damage 5-7', after:'Damage 6-8' },
  { id:'cloak',  name:'Ash Cloaks',    cost:30, note:'Forest cover +1 more', before:'Forest -2', after:'Forest -3' },
  { id:'heart',  name:'Warden Hearts', cost:40, note:'Every warden +4 max HP', before:'HP 15-22', after:'HP 19-26' },
  { id:'echo',   name:'Quick Echo',    cost:50, note:'Bell recharge 1 turn, not 2', before:'Recharge 2', after:'Recharge 1' },
];
export const TERRAIN = {
  '.': { name:'Meadow',    cover:0, cost:1 },
  'F': { name:'Forest',    cover:2, cost:2 },
  'H': { name:'High ground',cover:0, cost:1, high:true },
  'W': { name:'Water',     cover:0, cost:99 },
  '#': { name:'Wall',      cover:0, cost:99, blocks:true },
  'R': { name:'Rubble',    cover:1, cost:1 },
  'G': { name:'Gate',      cover:0, cost:1, gate:true },
  'S': { name:'Seize tile',cover:0, cost:1, seize:true },
};
