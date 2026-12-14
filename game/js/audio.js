// Synthesized sound: low drum, shadow whoosh, sun chime. No audio files.
(function (root) {
  'use strict';
  var ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slide) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  root.LS_AUDIO = {
    select: function () { tone(660, 0.08, 'sine', 0.05); },
    move: function () { tone(220, 0.12, 'triangle', 0.06, 160); },
    wait: function () { tone(392, 0.35, 'sine', 0.07, 587); },
    tilt: function () { tone(523, 0.4, 'sine', 0.07, 784); },
    strike: function () { tone(1200, 0.22, 'sawtooth', 0.05, 180); tone(90, 0.3, 'sine', 0.16, 45); },
    hurt: function () { tone(140, 0.25, 'square', 0.07, 70); },
    win: function () { [523, 659, 784].forEach(function (f, i) { setTimeout(function () { tone(f, 0.4, 'sine', 0.08); }, i * 130); }); }
  };
})(window);
