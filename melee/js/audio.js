/* 近战格斗 · 程序化音效（WebAudio，无需音频素材） */
(function (W) {
  'use strict';
  var M = W.MELEE;
  var ctx = null, master = null, noise = null;
  var S = M.Sound = { on: true };

  function boot() {
    if (ctx) return ctx;
    var AC = W.AudioContext || W.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = .5;
    master.connect(ctx.destination);
    var len = ctx.sampleRate * .6 | 0;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  S.resume = function () { if (ctx && ctx.state === 'suspended') ctx.resume(); };

  function env(node, t0, a, d, peak) {
    node.gain.setValueAtTime(0, t0);
    node.gain.linearRampToValueAtTime(peak, t0 + a);
    node.gain.exponentialRampToValueAtTime(.0001, t0 + a + d);
  }
  function playNoise(freq, q, type, a, d, peak, rate) {
    if (!S.on || !boot()) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noise;
    src.playbackRate.value = rate || 1;
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = ctx.createGain(); env(g, t, a, d, peak);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + a + d + .05);
  }
  function playTone(f0, f1, type, a, d, peak, detune) {
    if (!S.on || !boot()) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
    if (detune) o.detune.value = detune;
    var g = ctx.createGain(); env(g, t, a, d, peak);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + a + d + .05);
  }

  /* 挥空：短促高频扫过 */
  S.slash = function () { playNoise(2600, 1.2, 'bandpass', .01, .13, .22, 1.6); };
  /* 命中：低频撞击 + 中频脆响，p 为力度 0~1 */
  S.hit = function (p) {
    p = p == null ? 1 : p;
    playTone(150 * (2 - p), 42, 'sine', .004, .16 + .1 * p, .5 * p);
    playNoise(950, .8, 'bandpass', .004, .09, .3 * p, .8);
  };
  /* 大招命中：更厚、带尾音 */
  S.boom = function () {
    playTone(96, 30, 'sine', .006, .42, .75);
    playNoise(420, .6, 'lowpass', .006, .3, .4, .7);
    playTone(320, 60, 'triangle', .01, .5, .22);
  };
  /* 大招起手蓄力 */
  S.charge = function () { playTone(180, 720, 'sawtooth', .05, .38, .16); };
  S.ko = function () {
    playTone(220, 40, 'sawtooth', .01, .7, .4);
    playNoise(300, .5, 'lowpass', .01, .6, .35, .6);
  };
  S.step = function () { playNoise(1400, 2.5, 'bandpass', .003, .05, .07, 1); };
  S.ui = function () { playTone(680, 900, 'square', .002, .07, .1); };
  S.win = function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { playTone(f, f, 'triangle', .01, .28, .18); }, i * 110); }); };
  S.lose = function () { [440, 370, 294, 220].forEach(function (f, i) { setTimeout(function () { playTone(f, f * .9, 'sawtooth', .01, .34, .16); }, i * 140); }); };
  S.toggle = function () { S.on = !S.on; if (S.on) S.ui(); return S.on; };
})(window);
