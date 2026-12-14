// SWARMWARD data: every count shown on screen is counted from these tables.
// 6 bee classes, 12 abilities (2 per class), 8 wasp kinds, 12 missions.
export const COLS = 10, ROWS = 8;
export const POLLEN_MAX = 8, SWARM_DAMAGE = 8, POLLINATE_GAIN = 3;

export const BEE_CLASSES = [
  { id:'scout',   name:'Scout',   hp:14, move:4, range:1, sting:4, color:'#f6c945', scarf:'#2e7d6b',
    abilities:['Dash Pollen','Wing Feint'],
    blurb:'Fastest wings in the meadow. Pollinates, then slips away.' },
  { id:'lancer',  name:'Lancer',  hp:18, move:3, range:1, sting:6, color:'#f2a93b', scarf:'#b33a3a',
    abilities:['Lance Sting','Brace'],
    blurb:'A stinger like a fence post. Holds the clover gate.' },
  { id:'carrier', name:'Carrier', hp:16, move:3, range:1, sting:3, color:'#ffd95e', scarf:'#7a4fa3',
    abilities:['Heavy Baskets','Share Pollen'],
    blurb:'Pollen baskets twice the size. One flower, full charge.' },
  { id:'guard',   name:'Guard',   hp:22, move:2, range:1, sting:5, color:'#e8b13c', scarf:'#33549e',
    abilities:['Body Block','Queen\'s Shadow'],
    blurb:'Stands between the queen cell and anything with wings.' },
  { id:'singer',  name:'Singer',  hp:13, move:3, range:2, sting:3, color:'#f9d976', scarf:'#c2517d',
    abilities:['Mending Hum','Dizzy Note'],
    blurb:'Her hum closes wounds and scrambles wasp intent.' },
  { id:'elder',   name:'Elder',   hp:15, move:2, range:2, sting:5, color:'#d99a2b', scarf:'#5b4a2f',
    abilities:['Old Swarm Call','Wax Wall'],
    blurb:'Remembers every hornet year. Calls the swarm early.' },
];

export const WASP_KINDS = [
  { id:'darter',  name:'Darter',  hp:8,  move:4, range:1, sting:3, color:'#e2703a',
    blurb:'Quick, fragile, always first through the gate.' },
  { id:'mauler',  name:'Mauler',  hp:16, move:2, range:1, sting:6, color:'#c24b2e',
    blurb:'Slow wings, heavy sting. Block it or stun it.' },
  { id:'spitter', name:'Spitter', hp:10, move:3, range:2, sting:4, color:'#a86a2c',
    blurb:'Stings from two tiles away, over your guard.' },
  { id:'thief',   name:'Thief',   hp:9,  move:4, range:1, sting:2, color:'#8a5a33',
    blurb:'Goes for the flowers first. Starves your swarm.' },
  { id:'bulwark', name:'Bulwark', hp:20, move:2, range:1, sting:5, color:'#7d3b2a',
    blurb:'Armoured plates. Swarm it, do not trade stings.' },
  { id:'shrieker',name:'Shrieker',hp:11, move:3, range:2, sting:3, color:'#b3541e',
    blurb:'Its shriek cuts bee move by 1 next turn.' },
  { id:'hornet',  name:'Hornet',  hp:12, move:3, range:1, sting:6, color:'#d64533',
    blurb:'The queen-killer. Its intent is always the cell.' },
  { id:'matriarch',name:'Matriarch',hp:30,move:2, range:2, sting:7, color:'#8e2f4f',
    blurb:'Mother of the raid. Mission 12. Bring a full swarm.' },
];

export const MISSIONS = [
  { n:1,  name:'First Clover',        turns:6,  queen:24, foes:['darter','darter','thief'],
    objective:'Defeat every wasp. Learn to pollinate.' },
  { n:2,  name:'Thieves at Dawn',     turns:7,  queen:24, foes:['thief','thief','darter','spitter'],
    objective:'Protect the flowers. A starved swarm never stuns.' },
  { n:3,  name:'The Stone Path',      turns:7,  queen:24, foes:['mauler','darter','darter','spitter'],
    objective:'Hold the stone path. Stones block wasp wings.' },
  { n:4,  name:'Pondside Ambush',     turns:8,  queen:26, foes:['spitter','spitter','darter','mauler'],
    objective:'Cross the pond edge. Spitters sting over water.' },
  { n:5,  name:'Shrieking Hollow',    turns:8,  queen:26, foes:['shrieker','darter','darter','mauler','thief'],
    objective:'Silence the shrieker before it slows the hive.' },
  { n:6,  name:'Bulwark\'s Shadow',   turns:9,  queen:28, foes:['bulwark','darter','spitter','thief'],
    objective:'One bulwark, no trades. Charge the swarm.' },
  { n:7,  name:'Hornet at the Clover Gate', turns:9, queen:24,
    foes:['hornet','darter','spitter','mauler','thief'],
    objective:'The hornet wants the queen cell. Stun its intent.' },
  { n:8,  name:'Two Gates, One Hive', turns:10, queen:28,
    foes:['mauler','mauler','darter','darter','spitter','thief'],
    objective:'Wasps from both gates. Split the guard.' },
  { n:9,  name:'The Waxen Wall',      turns:10, queen:30,
    foes:['bulwark','hornet','darter','spitter','shrieker'],
    objective:'Survive 10 turns or clear the meadow.' },
  { n:10, name:'Ember Wasps',         turns:11, queen:30,
    foes:['hornet','hornet','mauler','darter','darter','spitter'],
    objective:'Two hornets. One swarm is not enough.' },
  { n:11, name:'The Last Flowers',    turns:11, queen:32,
    foes:['thief','thief','thief','bulwark','hornet','shrieker'],
    objective:'Every flower is a weapon. Keep them standing.' },
  { n:12, name:'Matriarch of the Raid', turns:12, queen:34,
    foes:['matriarch','hornet','bulwark','spitter','darter','darter'],
    objective:'Defeat the matriarch. The meadow ends here.' },
];

export const BEE_NAMES = ['Pip','Bramble','Mabel','Juno','Wren','Old Thistle'];
export const TERRAIN_INFO = {
  grass:  { label:'Meadow',        note:'Open ground. Bees and wasps cross freely.' },
  clover: { label:'Clover',        note:'Pollinate here: +3 pollen toward the swarm.' },
  flower: { label:'Sunflower',     note:'Pollinate here: +3 pollen. Thieves target it.' },
  stone:  { label:'Stone',         note:'Blocks movement and stings. Cover +2.' },
  pond:   { label:'Pond',          note:'Wasps will not cross. Bees skim at cost 2.' },
  hive:   { label:'Queen Cell',    note:'Defend it. If it falls, the meadow falls.' },
};
export const COUNTS = {
  classes: BEE_CLASSES.length,
  abilities: BEE_CLASSES.reduce((a,c)=>a+c.abilities.length,0),
  wasps: WASP_KINDS.length,
  missions: MISSIONS.length,
};
