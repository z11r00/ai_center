/* 启动与主循环 */
(function (G) {
  'use strict';
  var MJ = G.MJ, UI = G.UI, S = G.MJSound;
  var game = null, diff = 1, base = 1, roundNo = 1, timer = null;

  function $(id) { return document.getElementById(id); }

  /* 图集网格是固定布局，直接计算，免去 fetch（兼容 file://） */
  var cells = [];
  for (var i = 0; i < 29; i++) {
    cells.push({ id: i, x: (i % 6) * 106 + 5, y: Math.floor(i / 6) * 142 + 5, w: 96, h: 132 });
  }
  UI.init({ cells: cells });

  function fit() {
    var W = G.innerWidth, H = G.innerHeight;
    var tw = Math.floor(Math.min((W - 22) / 14.3, H * 0.088, 54));
    tw = Math.max(24, tw);
    var r = document.documentElement.style;
    r.setProperty('--tw', tw + 'px');
    r.setProperty('--th', Math.round(tw * 1.375) + 'px');
    r.setProperty('--sw', Math.max(14, Math.round(tw * 0.5)) + 'px');
    r.setProperty('--sh', Math.max(19, Math.round(tw * 0.6875)) + 'px');
    r.setProperty('--bw', Math.max(10, Math.round(tw * 0.34)) + 'px');
    r.setProperty('--bh', Math.max(14, Math.round(tw * 0.4675)) + 'px');
  }
  G.addEventListener('resize', fit);
  G.addEventListener('orientationchange', fit);
  fit();

  function segWire(id, cb) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      S.click();
      cb(parseInt(b.dataset.v, 10));
    });
  }
  segWire('segDiff', function (v) { diff = v; });
  segWire('segBase', function (v) { base = v; });

  function newGame() {
    roundNo = 1;
    game = new MJ.Game({
      diff: diff, base: base, dealer: 0, dealerRoll: true,
      startScores: [1000, 1000, 1000, 1000],
      on: function () { }
    });
    UI.bind(game);
    UI.setRound(roundNo);
    $('tbRound').textContent = '第 ' + roundNo + ' 局';
    $('start').classList.add('hidden');
    $('game').classList.remove('hidden');
    if (!timer) timer = setInterval(tick, 330);
  }

  function tick() {
    if (!game || game.over) { $('think').classList.add('hidden'); return; }
    if (Date.now() < (UI.pauseUntil || 0)) { $('think').classList.add('hidden'); return; }
    var waiting = (game.state === 'human-act' || game.state === 'human-claim');
    var isAI = game.players[game.turn].isAI;
    $('think').classList.toggle('hidden', waiting || !isAI);
    game.pump();
  }

  $('btnStart').onclick = function () { S.click(); S.hu(); newGame(); };
  $('btnNext').onclick = function () {
    S.click();
    $('settle').classList.add('hidden');
    roundNo++;
    var scores = game.players.map(function (p) { return p.score; });
    var dealer = game.nextDealer;
    game = new MJ.Game({ diff: diff, base: base, dealer: dealer, startScores: scores, on: function () { } });
    UI.bind(game);
    UI.setRound(roundNo);
    $('tbRound').textContent = '第 ' + roundNo + ' 局';
  };
  $('btnQuit').onclick = function () {
    S.click();
    $('settle').classList.add('hidden');
    $('game').classList.add('hidden');
    $('start').classList.remove('hidden');
    game = null;
  };
  $('btnHome').onclick = function () {
    S.click();
    if (confirm('放弃本局回大厅？')) $('btnQuit').onclick();
  };
  $('btnSound').onclick = function () {
    S.setEnabled(!S.enabled());
    $('btnSound').style.opacity = S.enabled() ? 1 : 0.4;
    if (S.enabled()) S.click();
  };
  $('btnRules').onclick = $('btnRules0').onclick = function () { S.click(); $('rules').classList.remove('hidden'); };
  var closeRules = function () { S.click(); $('rules').classList.add('hidden'); };
  $('btnRulesClose').onclick = $('btnRulesX').onclick = closeRules;
  $('btnStats0').onclick = function () { S.click(); UI.showStats(); };
  $('btnSite').onclick = function () { G.location.href = '../index.html'; };
  $('btnStatsClose').onclick = function () { S.click(); $('stats').classList.add('hidden'); };
  $('btnStatsReset').onclick = function () { S.click(); localStorage.removeItem('mj_stats'); UI.showStats(); };

  var qs = new URLSearchParams(G.location.search);
  if (qs.get('auto') === '1') {
    if (qs.get('diff')) diff = parseInt(qs.get('diff'), 10);
    if (qs.get('base')) base = parseInt(qs.get('base'), 10);
    newGame();
  }
})(typeof window !== 'undefined' ? window : global);
