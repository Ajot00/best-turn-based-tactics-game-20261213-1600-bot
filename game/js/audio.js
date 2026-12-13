// BELLWARD audio: WebAudio synth only. Bell toll, hit, step, heal, win.
let ctx=null, muted=false;
function ac(){ if(!ctx) ctx=new (window.AudioContext||window.webkitAudioContext)(); return ctx; }
function tone(freq,dur,type='sine',gain=.12,when=0){
  if(muted) return;
  try{ const a=ac(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime+when;
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur+.05);
  }catch(e){}
}
export const sfx={
  bell(){ tone(196,1.6,'sine',.22); tone(294,1.2,'sine',.12,.02); tone(392,.9,'triangle',.08,.04); },
  counterbell(){ tone(147,1.4,'sine',.2); tone(220,1,'sine',.1,.03); },
  hit(){ tone(140,.18,'square',.1); tone(70,.25,'sine',.16); },
  step(){ tone(320,.07,'triangle',.04); },
  heal(){ tone(523,.3,'sine',.08); tone(784,.4,'sine',.08,.12); },
  select(){ tone(660,.08,'triangle',.05); },
  win(){ [392,523,659,784].forEach((f,i)=>tone(f,.5,'triangle',.1,i*.14)); },
  lose(){ [330,262,196].forEach((f,i)=>tone(f,.6,'sine',.1,i*.2)); },
  toggleMute(){ muted=!muted; return muted; },
};
