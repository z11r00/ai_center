/* 一批未入库资源并排渲染，认人 + 认朝向（不镜像，看到的就是资源原始朝向）
 * 用法 ?p=assets/Nero/3.json,assets/Lady/4.json,... */
(function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  [].forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.remove('on'); });
  var list = (q.get('p') || '').split(',').filter(Boolean);
  var stage = M.debug.stage();
  var done = 0, out = [];
  list.forEach(function (path, i) {
    var char = { id: path, name: path, spine: path, height: 230,
      anims: { idle: 'battle_idle', attack: 'attack', sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate', hurt: 'hit', ko: 'death' } };
    M.loadCharData(char).then(function (a) {
      var ac = new M.Actor(char, a.data, a.effect);
      ac.setFace(1);
      ac.fit(200);
      ac.node.x = 90 + i * 125; ac.node.y = 330;
      ac.update(.4);
      stage.addChild(ac.node);
      out.push(i + ':' + path.split('/')[1]);
      if (++done === list.length) window.__GRID = 'ok ' + out.join(' ');
    }, function (e) {
      out.push(i + ':' + path.split('/')[1] + ' ERR');
      if (++done === list.length) window.__GRID = 'ok ' + out.join(' ');
    });
  });
})();
