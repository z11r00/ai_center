/* 近战格斗 · 启动、屏幕路由、Pixi 生命周期 */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;
  var app = null, screen = 'home', preview = null, cpuPreview = null, previewBox = null;
  var pvLayer = null, pvMask = null;
  var cpuShown = false;
  var sel = { char: M.CHARS[0], cpu: null, picked: false, scene: M.SCENES[0], diff: 1 };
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
    /* 预览模型画在全屏 canvas 上，不遮一下兵器会盖住右边的卡片 */
    pvLayer = new PIXI.Container();
    pvMask = new PIXI.Graphics();
    pvLayer.mask = pvMask;
    app.stage.addChild(pvLayer);
    var last = 0;
    app.ticker.add(function () {
      var now = W.performance && performance.now ? performance.now() : +new Date();
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016;
      last = now;
      if (screen === 'battle') M.Battle.update(dt);
      else if (screen === 'char') {
        if (preview) preview.update(dt);
        if (cpuPreview) cpuPreview.update(dt);
      }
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
  /* 翻转层是镜像的，visualBox 给的是未翻转的节点坐标，渲染朝左时要按原点取反 */
  function boxFor(actor) {
    var b = actor.visualBox();
    if (!b) return null;
    if (actor.flip.scale.x > 0) return b;
    return { x: -(b.x + b.w), y: b.y, w: b.w, h: b.h };
  }

  function placeOne(actor, box) {
    if (!actor) return;
    actor.fit(Math.max(60, box.height * .38));     // 对峙台只要半个身位的大小，留白给兵器交错
    var b = boxFor(actor);
    actor.node.x = box.left + box.width / 2 - (b ? b.x + b.w / 2 : 0);
    actor.node.y = box.top + box.height * .95;
  }

  function placePreview() {
    if (!previewBox) return;
    var r = M.Orient.rect(previewBox.getBoundingClientRect());
    pvMask.clear().beginFill(0xffffff).drawRect(r.left + 2, r.top + 2, r.width - 4, r.height - 4).endFill();
    var half = r.width / 2;
    placeOne(preview, { left: r.left, top: r.top, width: half, height: r.height });
    placeOne(cpuPreview, { left: r.left + half, top: r.top, width: half, height: r.height });
  }

  var pvOwner = { t: 0 }, cpuOwner = { t: 0 };

  function mountPreview(char, face, owner, done) {
    var t = ++owner.t;
    M.loadCharData(char).then(function (assets) {
      /* 连点时旧的回包要作废，否则台上会留一个没人管的模型 */
      if (screen !== 'char' || owner.t !== t) return;
      var actor = new M.Actor(char, assets.data, assets.effect);
      actor.setFace(face);
      pvLayer.addChild(actor.node);
      done(actor);
      placePreview();
    })['catch'](function (e) { console.warn('预览加载失败', e); });
  }

  function setPreview(char) {
    if (preview) { preview.destroy(); preview = null; }
    mountPreview(char, 1, pvOwner, function (a) { preview = a; });
  }

  function setCpuPreview(char) {
    if (cpuPreview) { cpuPreview.destroy(); cpuPreview = null; }
    mountPreview(char, -1, cpuOwner, function (a) { cpuPreview = a; });
  }

  /* ---------- 屏幕路由 ---------- */
  function show(name) {
    screen = name;
    ['Home', 'Char', 'Scene', 'Battle'].forEach(function (k) {
      $('scr' + k).classList.toggle('on', k.toLowerCase() === name);
    });
    M.Input.enable(name === 'battle' && !paused);
    document.body.classList.toggle('fight', name === 'battle');
    if (name !== 'char') {
      if (preview) { preview.destroy(); preview = null; }
      if (cpuPreview) { cpuPreview.destroy(); cpuPreview = null; }
    }
    if (name === 'char') {
      previewBox = $('charPreview');
      cpuShown = false;
      previewBox.classList.remove('versus');
      setPreview(sel.char);
      if (sel.picked) revealCpu();                   // 从场景页返回时对手不必再选一次
    }
    M.Sound.resume();
  }

  function loadOverlay(on, txt) {
    $('ovLoad').classList.toggle('on', on);
    if (txt) $('loadTxt').textContent = txt;
  }

  /* ---------- 角色卡 ---------- */
  var SPELL_KEYS = ['K', 'L', ';'];      // 与 input.js 的主键位一致，数字 1/2/3 同效

  var pinnedCpu = null;

  function buildChars() {
    var g = $('charGrid');
    sel.cpu = pinnedCpu || U.pick(M.CHARS.filter(function (c) { return c.unlocked; }));
    sel.picked = false;
    cpuShown = false;
    $('pv1').textContent = sel.char.name;
    g.innerHTML = '';
    M.CHARS.forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'card' + (c.unlocked ? '' : ' lock') + (c === sel.char ? ' on' : '');
      if (c.unlocked) {
        var st = c.stars || ['★★★★', '★★★'];
        d.innerHTML = '<div class="cname">' + c.name + '</div><div class="ctitle">' + c.title + '</div>' +
          '<div class="stat"><span>攻击</span><span>' + st[0] + '</span></div>' +
          '<div class="stat"><span>速度</span><span>' + st[1] + '</span></div>' +
          '<div class="stat"><span>大招</span><span>' + (c.spells || []).length + ' 段</span></div>';
        d.onclick = function () {
          sel.char = c;
          sel.picked = true;
          g.querySelectorAll('.card').forEach(function (e) { e.classList.remove('on'); });
          d.classList.add('on');
          $('pv1').textContent = c.name;
          setPreview(c);
          revealCpu();
          M.Sound.ui();
        };
      } else {
        d.innerHTML = '<div class="cname">' + c.name + '</div><div class="lockTxt">敬请期待</div>';
      }
      g.appendChild(d);
    });
  }

  /* 玩家选完之后才亮出 CPU 抽中的对手 */
  function revealCpu() {
    if (cpuShown || !sel.cpu) return;
    cpuShown = true;
    $('pv2').textContent = sel.cpu.name;
    previewBox.classList.add('versus');
    setCpuPreview(sel.cpu);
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
    var kb = !(M.Orient.touch && M.Orient.touch());
    box.innerHTML = '';
    list.forEach(function (sp, i) {
      var b = document.createElement('button');
      b.className = 'skill sp sp' + (i + 1);
      b.dataset.sp = i;
      b.innerHTML = '<b>' + sp.name + '</b><small>' + (kb ? SPELL_KEYS[i] + ' · ' : '') + sp.cost + '</small>';
      box.appendChild(b);
    });
    M.Input.setSpellSlots(list.length);
  }

  function startFight() {
    var cpu = sel.cpu || sel.char;
    buildSpellBtns(sel.char);
    loadOverlay(true, '加载 ' + (cpu === sel.char ? sel.char.name : sel.char.name + ' / ' + cpu.name) + ' 与场景资源…');
    M.Battle.start({
      char: sel.char, cpu: cpu, scene: sel.scene, diff: sel.diff,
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
  /* 帮助页的名单与大招表跟着 CHARS 走，加人物不用回来改 HTML */
  function fillHelp() {
    var on = M.CHARS.filter(function (c) { return c.unlocked; });
    $('helpNames').textContent = on.map(function (c) { return c.name; }).join('、');
    $('helpSpells').innerHTML = on.map(function (c) {
      return '<b>' + c.name + '</b> ' + (c.spells || []).map(function (s) {
        return s.name + ' ' + s.cost;
      }).join(' / ');
    }).join('，') + '。';
  }

  function bind() {
    fillHelp();
    $('btnStart').onclick = function () { M.Sound.ui(); buildChars(); show('char'); };
    $('btnHelp').onclick = function () {
      var b = $('helpBox'); b.hidden = !b.hidden; M.Sound.ui();
    };
    $('btnSound').onclick = function () {
      this.textContent = '音效：' + (M.Sound.toggle() ? '开' : '关');
    };
    $('btnSite').onclick = function () { location.href = '../index.html'; };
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
    /* 调试直达：?screen=char|scene|battle&char=kate&cpu=dante&diff=2 */
    var q = new URLSearchParams(W.location.search);
    function findChar(id) {
      return M.CHARS.filter(function (x) { return x.id === id && x.unlocked; })[0];
    }
    var cid = q.get('char');
    if (cid) { var c = findChar(cid); if (c) sel.char = c; }
    var uid = q.get('cpu');
    if (uid) pinnedCpu = findChar(uid) || null;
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
    cpuPreview: function () { return cpuPreview; },
    sel: sel
  };
})(window);
