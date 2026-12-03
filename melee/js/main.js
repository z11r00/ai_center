/* 近战格斗 · 启动、屏幕路由、Pixi 生命周期 */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;
  var app = null, screen = 'home', preview = null, previewBox = null;
  var sel = { char: M.CHARS[0], scene: M.SCENES[0], diff: 1 };
  var paused = false;

  function $(id) { return document.getElementById(id); }

  /* ---------- Pixi ---------- */
  function bootPixi() {
    app = new PIXI.Application({
      backgroundAlpha: 0, antialias: true, autoDensity: true,
      resolution: Math.min(W.devicePixelRatio || 1, 2),
      width: M.Orient.w(), height: M.Orient.h()
    });
    $('pixiHost').appendChild(app.view);
    M.Battle.attach(app);
    var last = 0;
    app.ticker.add(function () {
      var now = W.performance && performance.now ? performance.now() : +new Date();
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016;
      last = now;
      if (screen === 'battle') M.Battle.update(dt);
      else if (screen === 'char' && preview) preview.update(dt);
    });
    M.Orient.init(fitView);
  }

  function fitView() {
    if (!app) return;
    var w = M.Orient.w(), h = M.Orient.h();
    app.renderer.resize(w, h);
    M.Battle.resize(w, h);
    if (screen === 'char') placePreview();
  }

  /* ---------- 选人预览 ---------- */
  function placePreview() {
    if (!preview) return;
    var r = M.Orient.rect(previewBox.getBoundingClientRect());
    var h = Math.max(80, r.height * .88);
    var b = preview.visualBox();
    if (b && b.w) h = Math.min(h, r.width * .94 * b.h / b.w);   // 兵器宽的角色按框宽收
    preview.fit(h);
    b = preview.visualBox();
    preview.node.x = r.left + r.width / 2 - (b ? b.x + b.w / 2 : 0);
    preview.node.y = r.top + r.height * .95;
  }

  function setPreview(char) {
    if (preview) { preview.destroy(); preview = null; }
    M.loadCharData(char).then(function (assets) {
      if (screen !== 'char') return;
      preview = new M.Actor(char, assets.data, assets.effect);
      preview.setFace(1);
      app.stage.addChild(preview.node);
      placePreview();
    })['catch'](function (e) { console.warn('预览加载失败', e); });
  }

  /* ---------- 屏幕路由 ---------- */
  function show(name) {
    screen = name;
    ['Home', 'Char', 'Scene', 'Battle'].forEach(function (k) {
      $('scr' + k).classList.toggle('on', k.toLowerCase() === name);
    });
    M.Input.enable(name === 'battle' && !paused);
    document.body.classList.toggle('fight', name === 'battle');
    if (name !== 'char' && preview) { preview.destroy(); preview = null; }
    if (name === 'char') { previewBox = $('charPreview'); setPreview(sel.char); }
    M.Sound.resume();
  }

  function loadOverlay(on, txt) {
    $('ovLoad').classList.toggle('on', on);
    if (txt) $('loadTxt').textContent = txt;
  }

  /* ---------- 角色卡 ---------- */
  var KEYS = ['1', '2', '3'];

  function buildChars() {
    var g = $('charGrid');
    g.innerHTML = '';
    M.CHARS.forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'card' + (c.unlocked ? '' : ' lock') + (c === sel.char ? ' on' : '');
      if (c.unlocked) {
        var st = c.stars || ['★★★★', '★★★'];
        d.innerHTML = '<div class="cname">' + c.name + '</div><div class="ctitle">' + c.title + '</div>' +
          '<div class="stat"><span>攻击</span><span>' + st[0] + '</span></div>' +
          '<div class="stat"><span>速度</span><span>' + st[1] + '</span></div>' +
          '<div class="stat"><span>体力</span><span>' + M.CFG.HP + '</span></div>' +
          '<div class="stat"><span>大招</span><span>' + (c.spells || []).length + ' 段</span></div>';
        d.onclick = function () {
          sel.char = c;
          g.querySelectorAll('.card').forEach(function (e) { e.classList.remove('on'); });
          d.classList.add('on');
          $('charPreview').querySelector('.pvHint').textContent = c.name;
          setPreview(c);
          M.Sound.ui();
        };
      } else {
        d.innerHTML = '<div class="cname">' + c.name + '</div><div class="lockTxt">敬请期待</div>';
      }
      g.appendChild(d);
    });
  }

  /* ---------- 场景卡 ---------- */
  function buildScenes() {
    var g = $('sceneGrid');
    g.innerHTML = '';
    M.SCENES.forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'scene' + (s.locked ? ' lock' : '') + (s === sel.scene ? ' on' : '');
      if (s.locked) {
        d.innerHTML = '<span>' + s.name + '</span>';
      } else {
        d.innerHTML = '<img src="' + s.img + '" alt="' + s.name + '"><span>' + s.name + '</span>';
        d.onclick = function () {
          sel.scene = s;
          g.querySelectorAll('.scene').forEach(function (e) { e.classList.remove('on'); });
          d.classList.add('on');
          M.Sound.ui();
        };
      }
      g.appendChild(d);
    });
  }

  /* ---------- 战斗 ---------- */
  function buildSpellBtns(char) {
    var box = $('spellBtns'), list = char.spells || [];
    box.innerHTML = '';
    list.forEach(function (sp, i) {
      var b = document.createElement('button');
      b.className = 'skill sp sp' + (i + 1);
      b.dataset.sp = i;
      b.innerHTML = '<b>' + sp.name + '</b><small>' + (KEYS[i] || '') + ' · ' + sp.cost + '</small>';
      box.appendChild(b);
    });
    M.Input.setSpellSlots(list.length);
  }

  function startFight() {
    buildSpellBtns(sel.char);
    loadOverlay(true, '加载 ' + sel.char.name + ' 与场景资源…');
    M.Battle.start({
      char: sel.char, scene: sel.scene, diff: sel.diff,
      onEnd: function (res) {
        loadOverlay(false);
        var win = res.result === 'win';
        $('resTitle').textContent = res.result === 'draw' ? '平局' : (win ? '胜利' : '败北');
        $('resTitle').style.color = win ? '#f0c060' : '#e0453c';
        $('resDetail').textContent = '用时 ' + res.time + ' 秒 · 最高连击 ' + (res.combo || 1) + ' · AI ' + M.DIFFS[sel.diff].name;
        $('ovResult').classList.add('on');
        M.Input.enable(false);
      }
    }).then(function () {
      loadOverlay(false);
      paused = false;
      $('ovResult').classList.remove('on');
      show('battle');
    })['catch'](function (e) {
      console.error(e);
      loadOverlay(true, '资源加载失败：' + e.message + '（请用 http:// 访问，file:// 下取不到 spine 资源）');
    });
  }

  function pauseToggle(force) {
    if (screen !== 'battle') return;
    paused = force == null ? !paused : force;
    $('ovPause').classList.toggle('on', paused);
    M.Battle.paused(paused);
    M.Input.enable(!paused);
    if (paused) M.Input.resetStick();
  }

  /* ---------- 绑定 ---------- */
  function bind() {
    $('btnStart').onclick = function () { M.Sound.ui(); buildChars(); show('char'); };
    $('btnHelp').onclick = function () {
      var b = $('helpBox'); b.hidden = !b.hidden; M.Sound.ui();
    };
    $('btnSound').onclick = function () {
      this.textContent = '音效：' + (M.Sound.toggle() ? '开' : '关');
    };
    $('btnToScene').onclick = function () { M.Sound.ui(); buildScenes(); show('scene'); };
    $('btnFight').onclick = function () { M.Sound.ui(); startFight(); };
    $('btnPause').onclick = function () { pauseToggle(true); };
    $('btnResume').onclick = function () { pauseToggle(false); };
    $('btnQuit').onclick = function () { pauseToggle(false); M.Battle.destroy(); show('home'); };
    $('btnAgain').onclick = function () { $('ovResult').classList.remove('on'); startFight(); };
    $('btnToChar').onclick = function () { $('ovResult').classList.remove('on'); M.Battle.destroy(); buildChars(); show('char'); };
    $('btnHome').onclick = function () { $('ovResult').classList.remove('on'); M.Battle.destroy(); show('home'); };
    document.querySelectorAll('.back').forEach(function (b) {
      b.onclick = function () { show(b.dataset.back === 'home' ? 'home' : 'char'); };
    });
    $('segDiff').onclick = function (e) {
      if (!e.target.dataset.v) return;
      sel.diff = +e.target.dataset.v;
      [].forEach.call(this.children, function (c) { c.classList.remove('on'); });
      e.target.classList.add('on');
      M.Sound.ui();
    };
    M.Input.onPause = function () { if (screen === 'battle') pauseToggle(); };
    M.Input.onEnter = function () {
      if ($('ovResult').classList.contains('on')) $('btnAgain').click();
      else if (screen === 'home') $('btnStart').click();
      else if (screen === 'char') $('btnToScene').click();
      else if (screen === 'scene') $('btnFight').click();
    };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'battle') pauseToggle(true);
    });
  }

  W.addEventListener('load', function () {
    bootPixi();
    M.Input.init();
    bind();
    show('home');
    /* 调试直达：?screen=char|scene|battle&char=kate&diff=2 */
    var q = new URLSearchParams(W.location.search);
    var cid = q.get('char');
    if (cid) {
      var c = M.CHARS.filter(function (x) { return x.id === cid && x.unlocked; })[0];
      if (c) sel.char = c;
    }
    if (q.get('diff') != null && M.DIFFS[+q.get('diff')]) sel.diff = +q.get('diff');
    var jump = q.get('screen');
    if (jump === 'battle') { buildChars(); buildScenes(); startFight(); }
    else if (jump === 'char') { buildChars(); show('char'); }
    else if (jump === 'scene') { buildScenes(); show('scene'); }
  });

  M.debug = {
    stage: function () { return app ? app.stage : null; },
    app: function () { return app; },
    preview: function () { return preview; },
    sel: sel
  };
})(window);
