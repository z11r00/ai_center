/* UI 渲染与交互 */
(function (G) {
  'use strict';
  var MJ = G.MJ, S = G.MJSound;
  var UI = G.UI = {};
  var ATLAS = null, game = null, selected = -1;
  var NAMES = ['你', '下家', '对家', '上家'];

  function $(id) { return document.getElementById(id); }

  UI.init = function (atlas) { ATLAS = atlas; };

  function tileEl(kind, cls) {
    var d = document.createElement('div');
    d.className = 't' + (cls ? ' ' + cls : '');
    var cell = ATLAS.cells[kind];
    d.style.setProperty('--cx', (-cell.x / 96).toFixed(5));
    d.style.setProperty('--cy', (-cell.y / 96).toFixed(5));
    d.dataset.kind = kind;
    return d;
  }
  UI.tileEl = tileEl;

  /* ---------------- 渲染 ---------------- */
  function renderHand(animateDraw) {
    var box = $('hand0');
    box.innerHTML = '';
    var hand = game.players[0].hand;
    var di = -1;
    if (game.drawn >= 0) {
      for (var i = hand.length - 1; i >= 0; i--) if (hand[i] === game.drawn) { di = i; break; }
    }
    var order = [];
    for (var j = 0; j < hand.length; j++) if (j !== di) order.push(j);
    if (di >= 0) order.push(di);
    for (var n = 0; n < order.length; n++) {
      var k = order[n];
      var t = tileEl(hand[k]);
      t.dataset.i = k;
      if (k === di) { t.classList.add('drawn'); if (animateDraw) t.classList.add('in'); }
      if (k === selected) t.classList.add('sel');
      box.appendChild(t);
    }
  }

  function renderBacks(seat) {
    var id = ['none', 'backs1', 'backs2', 'backs3'][seat];
    if (seat === 0) return;
    var box = $(id);
    var n = game.players[seat].hand.length;
    if (box.childElementCount === n) return;
    box.innerHTML = '';
    for (var i = 0; i < n; i++) box.appendChild(tileEl(28, 'mini'));
  }

  function renderRivers() {
    for (var s = 0; s < 4; s++) {
      var box = $('river' + s);
      box.innerHTML = '';
      var r = game.players[s].river;
      for (var i = 0; i < r.length; i++) box.appendChild(tileEl(r[i], 'small'));
    }
  }

  function renderLast() {
    var box = $('lastTile');
    box.innerHTML = '';
    if (!game.lastDiscard) return;
    var t = tileEl(game.lastDiscard.kind, 'mid');
    var w = document.createElement('span');
    w.className = 'who';
    w.textContent = NAMES[game.lastDiscard.from] + ' 打';
    box.appendChild(t); box.appendChild(w);
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  }

  function renderMelds(seat) {
    var box = $('melds' + seat);
    box.innerHTML = '';
    var ms = game.players[seat].melds;
    for (var i = 0; i < ms.length; i++) {
      var g = document.createElement('div');
      g.className = 'mg';
      var m = ms[i];
      var faces = m.type === 'an' ? [28, m.kind, m.kind, 28] : (m.type === 'peng' ? [m.kind, m.kind, m.kind] : [m.kind, m.kind, m.kind, m.kind]);
      for (var f = 0; f < faces.length; f++) g.appendChild(tileEl(faces[f], 'small'));
      box.appendChild(g);
    }
  }

  function renderScores() {
    for (var s = 0; s < 4; s++) {
      var p = game.players[s];
      $('sp' + s).querySelector('.cn').textContent = p.score;
      if (s === 0) $('tbCoin').textContent = p.score;
      $('sp' + s).querySelector('.dz').classList.toggle('hidden', game.dealer !== s);
    }
    $('tbWall').textContent = '余 ' + game.wall.length;
    $('tbDealer').textContent = '庄:' + NAMES[game.dealer];
  }

  function renderTurn() {
    for (var s = 0; s < 4; s++) $('sp' + s).classList.toggle('act', game.turn === s && !game.over);
  }

  function banner(text) {
    var b = $('banner');
    b.textContent = text;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }
  UI.banner = banner;

  /* ---------------- 开局掷骰 ---------------- */
  var PIPS = {
    1: [[1, 1]],
    2: [[0, 0], [2, 2]],
    3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]]
  };
  function dieEl(v, red, delay) {
    var d = document.createElement('div');
    d.className = 'die' + (red ? ' red' : '');
    if (delay) d.style.animationDelay = delay + 'ms';
    for (var i = 0; i < PIPS[v].length; i++) {
      var p = PIPS[v][i], n = document.createElement('i');
      n.style.left = (16 + p[0] * 34) + '%';
      n.style.top = (16 + p[1] * 34) + '%';
      d.appendChild(n);
    }
    return d;
  }

  UI.pauseUntil = 0;
  function showDice(d) {
    var box = $('diceBox'), wrap = $('diceWrap'), txt = $('diceTxt');
    if (!box || !wrap) return;
    var values = d.type === 'dealer' ? d.rolls : d.values;
    var hi = d.type === 'dealer' ? Math.max.apply(null, d.rolls) : 0;
    wrap.innerHTML = '';
    for (var i = 0; i < values.length; i++) {
      var die = dieEl(values[i], d.type === 'dealer' && values[i] === hi, i * 90);
      if (d.type === 'dealer') {
        var col = document.createElement('div');
        col.className = 'dieCol';
        var tag = document.createElement('s');
        tag.textContent = NAMES[i];
        if (values[i] === hi) tag.className = 'win';
        col.appendChild(die); col.appendChild(tag);
        wrap.appendChild(col);
      } else wrap.appendChild(die);
    }
    wrap.classList.remove('roll'); void wrap.offsetWidth; wrap.classList.add('roll');

    var door = null;
    if (d.type === 'open') { door = $('sp' + d.openSeat); if (door) door.classList.add('door'); }

    if (d.type === 'dealer') {
      txt.innerHTML = '定庄：四位各掷一枚，' + d.dealerName + '掷出 <b>' + hi + ' 点</b> 最大 → ' +
        (d.dealer === 0 ? '你做庄' : d.dealerName + '坐庄');
    } else {
      txt.innerHTML = '<b>' + d.values[0] + ' + ' + d.values[1] + ' = ' + d.sum + '</b>，从' +
        d.openName + '门前的牌墙数 <b>' + d.stacks + ' 墩</b>，第 ' + d.stacks + ' 墩起牌';
    }
    box.classList.remove('hidden');
    if (S.dice) S.dice(values.length);
    var ms = d.type === 'dealer' ? 2100 : 1900;
    UI.pauseUntil = Date.now() + ms;
    setTimeout(function () {
      box.classList.add('hidden');
      if (door) door.classList.remove('door');
    }, ms);
  }
  UI.showDice = showDice;

  /* ---------------- 操作按钮 ---------------- */
  function clearActions() { $('actions').innerHTML = ''; }
  function btn(label, cls, fn) {
    var b = document.createElement('button');
    b.textContent = label;
    if (cls) b.className = cls;
    b.onclick = function () { S.click(); fn(); };
    $('actions').appendChild(b);
  }
  function showSelfActions(opts, afterPeng) {
    clearActions();
    if (!opts) return;
    if (opts.hu) btn('胡', 'hu', function () { game.humanSelfHu(); });
    for (var i = 0; i < opts.gangs.length; i++) {
      (function (g) {
        btn('杠', '', function () { game.humanSelfGang(g.kind); });
      })(opts.gangs[i]);
    }
    if (!afterPeng && (opts.hu || opts.gangs.length)) btn('过', 'pass', function () { game.humanSelfPass(); });
  }
  function showClaimActions(opts, tile) {
    clearActions();
    if (opts.hu) btn('胡', 'hu', function () { game.humanClaim('hu'); });
    if (opts.gang) btn('杠', '', function () { game.humanClaim('gang'); });
    if (opts.peng) btn('碰', '', function () { game.humanClaim('peng'); });
    btn('过', 'pass', function () { game.humanClaim('pass'); });
  }

  /* ---------------- 事件绑定 ---------------- */
  UI.bind = function (g) {
    game = g;
    selected = -1;
    UI.pauseUntil = 0;
    var db = $('diceBox'); if (db) db.classList.add('hidden');
    g.on = function (t, d) { route(t, d); };
    renderAll();
  };

  function renderAll() {
    renderHand(false);
    for (var s = 1; s < 4; s++) { renderBacks(s); renderMelds(s); }
    renderMelds(0);
    renderRivers();
    renderScores();
    renderTurn();
    $('lastTile').innerHTML = '';
    $('tbRound').textContent = '第 ' + (g_round()) + ' 局';
  }

  var roundNo = 1;
  function g_round() { return roundNo; }
  UI.setRound = function (n) { roundNo = n; };

  function route(t, d) {
    if (t === 'dice') { showDice(d); renderScores(); renderTurn(); }
    else if (t === 'deal') { renderAll(); S.draw(); }
    else if (t === 'turn') { renderTurn(); }
    else if (t === 'draw') {
      $('tbWall').textContent = '余 ' + d.wall;
      if (d.seat === 0) { renderHand(true); S.draw(); }
      else { renderBacks(d.seat); S.draw(); }
    }
    else if (t === 'discard') {
      if (d.seat === 0) { selected = -1; renderHand(false); }
      else renderBacks(d.seat);
      renderRivers(); renderLast(); S.discard();
    }
    else if (t === 'claim') {
      banner(d.type === 'hu' ? '胡' : (d.type === 'peng' ? '碰' : '杠'));
      if (d.type === 'peng') S.peng(); else if (d.type === 'gang') S.gang();
    }
    else if (t === 'meld') { renderMelds(d.seat); if (d.seat === 0) renderHand(false); renderBacks(d.seat); }
    else if (t === 'pay') { renderScores(); S.coin(); }
    else if (t === 'prompt') {
      if (d.kind === 'clear') { clearActions(); $('think').classList.add('hidden'); }
      else if (d.kind === 'self') showSelfActions(d.options, d.afterPeng);
      else if (d.kind === 'claim') showClaimActions(d.options, d.tile);
    }
    else if (t === 'round-end') { clearActions(); renderScores(); showSettle(d); }
  }
  UI.route = route;

  /* ---------------- 人类出牌 ---------------- */
  $('hand0') && $('hand0').addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.t') : null;
    if (!t || !game || game.state !== 'human-act') return;
    var idx = +t.dataset.i;
    if (selected === idx) {
      var k = game.players[0].hand[idx];
      if (k === MJ.ZHONG) { banner('红中不能打'); return; }
      game.humanDiscard(k);
    } else {
      selected = idx; S.select(); renderHand(false);
    }
  });

  /* ---------------- 结算 ---------------- */
  function showSettle(d) {
    var body = $('stBody');
    body.innerHTML = '';
    if (d.type === 'win') {
      $('stTitle').textContent = d.ctx.selfDraw ? '自摸胡牌' : (d.ctx.qiangGang ? '抢杠胡' : '点炮胡');
      d.details.forEach(function (x) {
        var line = document.createElement('div');
        line.className = 'wline';
        line.innerHTML = '<span>' + NAMES[x.seat] + ' 胡牌 <span class="fans">' +
          x.fans.map(function (f) { return f.n + f.f; }).join(' ') + '</span> = ' + x.fan + '番</span>' +
          '<span class="dlt up">+' + x.gain + '</span>';
        body.appendChild(line);
      });
      if (d.winners.indexOf(0) >= 0) S.hu(); else S.lose();
    } else {
      $('stTitle').textContent = '流局 · 查大叫';
      for (var i = 0; i < 4; i++) {
        var l = document.createElement('div');
        l.className = 'wline';
        l.innerHTML = '<span>' + NAMES[i] + (d.ting[i] ? ' 听牌(' + d.fans[i] + '番)' : ' 未听牌') + '</span><span></span>';
        body.appendChild(l);
      }
      S.lose();
    }
    var dl = document.createElement('div');
    dl.style.marginTop = '8px';
    dl.innerHTML = d.deltas.map(function (v, i) {
      return '<span style="margin-right:10px">' + NAMES[i] + ' <b class="dlt ' + (v >= 0 ? 'up' : 'dn') + '">' + (v >= 0 ? '+' : '') + v + '</b></span>';
    }).join('');
    body.appendChild(dl);
    var sc = document.createElement('div');
    sc.style.marginTop = '6px';
    sc.style.color = '#cfa863';
    sc.textContent = '总分 ' + d.scores.join(' / ');
    body.appendChild(sc);
    $('settle').classList.remove('hidden');
    saveStats(d);
  }

  /* ---------------- 战绩 ---------------- */
  function loadStats() {
    try { return JSON.parse(localStorage.getItem('mj_stats') || '{}'); } catch (e) { return {}; }
  }
  function saveStats(d) {
    var s = loadStats();
    s.games = (s.games || 0) + 1;
    if (d.type === 'win') {
      if (d.winners.indexOf(0) >= 0) s.wins = (s.wins || 0) + 1;
      d.details.forEach(function (x) { if (x.seat === 0 && x.fan > (s.bestFan || 0)) s.bestFan = x.fan; });
    } else s.liuju = (s.liuju || 0) + 1;
    s.coins = (s.coins || 0) + d.deltas[0];
    localStorage.setItem('mj_stats', JSON.stringify(s));
  }
  UI.showStats = function () {
    var s = loadStats();
    $('stStats').innerHTML =
      '对局 <b>' + (s.games || 0) + '</b> 场<br>胡牌 <b>' + (s.wins || 0) + '</b> 场 · 流局 <b>' + (s.liuju || 0) + '</b> 场<br>' +
      '最高番 <b>' + (s.bestFan || 0) + '</b> 番<br>累计金币 <b>' + (s.coins || 0) + '</b>';
    $('stats').classList.remove('hidden');
  };
})(typeof window !== 'undefined' ? window : global);
