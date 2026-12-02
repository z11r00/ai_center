/* WebAudio 合成音效：零素材依赖 */
(function (G) {
  'use strict';
  var S = {};
  var ctx = null, on = true;
  function ac() {
    if (!ctx) {
      var AC = G.AudioContext || G.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  S.setEnabled = function (v) { on = v; };
  S.enabled = function () { return on; };

  function tone(freq, dur, type, gain, when, slide) {
    if (!on) return;
    var c = ac(); if (!c) return;
    var t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, gain, freq, when) {
    if (!on) return;
    var c = ac(); if (!c) return;
    var t = c.currentTime + (when || 0);
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800;
    var g = c.createGain(); g.gain.value = gain || 0.25;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t);
  }

  S.discard = function () { noise(0.06, 0.3, 2400); tone(320, 0.05, 'triangle', 0.12); };
  S.draw = function () { noise(0.035, 0.14, 3200); };
  S.select = function () { tone(660, 0.05, 'sine', 0.1); };
  S.peng = function () { tone(392, 0.12, 'square', 0.16); tone(523, 0.14, 'square', 0.14, 0.07); };
  S.gang = function () { tone(196, 0.18, 'square', 0.2); tone(262, 0.2, 'square', 0.16, 0.09); noise(0.08, 0.2, 900); };
  S.hu = function () {
    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.2, i * 0.09); });
    noise(0.2, 0.12, 1200);
  };
  S.coin = function () { tone(1319, 0.07, 'sine', 0.12); tone(1760, 0.1, 'sine', 0.1, 0.05); };
  S.lose = function () { tone(330, 0.2, 'sine', 0.14); tone(247, 0.3, 'sine', 0.12, 0.12); };
  S.click = function () { tone(880, 0.04, 'sine', 0.08); };
  S.dice = function (n) {
    var k = 4 + (n || 2);
    for (var i = 0; i < k; i++) noise(0.04, 0.1 + Math.random() * 0.08, 1100 + Math.random() * 1600, i * 0.07);
    tone(150, 0.12, 'triangle', 0.14, k * 0.07 + 0.05, 90);
  };
  G.MJSound = S;
})(typeof window !== 'undefined' ? window : global);
