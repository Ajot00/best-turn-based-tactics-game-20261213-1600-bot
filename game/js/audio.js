// Tiny WebAudio synth: buzz, sting, pollinate chime, swarm roar.
// No audio files, starts only after a user gesture.
let ctx = null, muted = false;
export function setMuted(m){ muted = m; }
export function isMuted(){ return muted; }
function ac(){
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type='sine', gain=.12, slideTo=null, delay=0){
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + .02);
  } catch(e) { /* audio is decoration, never break the game */ }
}
export const sfx = {
  select(){ tone(660,.07,'triangle',.06); },
  move(){ tone(320,.12,'sine',.05,520); },
  pollinate(){ tone(880,.14,'sine',.1); tone(1320,.18,'sine',.08,null,.08); },
  sting(){ tone(1400,.1,'sawtooth',.07,300); },
  swarm(){ for (let i=0;i<7;i++) tone(180+i*40,.5,'sawtooth',.045,420+i*60,i*.05); },
  hurt(){ tone(220,.2,'square',.07,110); },
  win(){ [523,659,784,1046].forEach((f,i)=>tone(f,.28,'triangle',.1,null,i*.13)); },
  lose(){ [392,330,262,196].forEach((f,i)=>tone(f,.32,'triangle',.1,null,i*.16)); },
  turn(){ tone(494,.1,'triangle',.07); tone(740,.12,'triangle',.07,null,.09); },
};
