/* 招式胶片：未镜像下按时间等分采样 6 帧，肉眼确认出招方向与兵器轨迹
 * ?char=tia&anim=attack      已入库角色
 * ?p=assets/Tom/8.json&e=assets/Tom/8_effect.json&anim=attack   未入库资源 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var c;
  if (q.get('p')) {
    c = { id: q.get('p'), name: q.get('p'), spine: q.get('p'), effect: q.get('e') || undefined, height: 230,
      anims: { idle: 'battle_idle', attack: 'attack', sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate', hurt: 'hit', ko: 'death' } };
  } else {
    c = M.CHARS.filter(function (x) { return x.id === (q.get('char') || 'kate'); })[0];
  }
  var anim = q.get('anim') || 'attack';
  var a = await M.loadCharData(c);
  var stage = M.debug.stage();
  var out = [];
  for (var i = 0; i < 6; i++) {
    var ac = new M.Actor(c, a.data, a.effect);
    ac.setFace(1);
    ac.play(anim, false);
    var d = ac.spine.state.tracks[0].animation.duration;
    ac.update(d * (i + 1) / 7);
    ac.fit(150);
    ac.node.x = 70 + i * 130; ac.node.y = 300;
    stage.addChild(ac.node);
    out.push(Math.round((i + 1) / 7 * 100) + '%');
  }
  window.__ORIENT = c.id + ' ' + anim + ' ' + out.join(' ');
})().then(null, function (e) { window.__ORIENT = 'ERR ' + (e && e.stack || e); });
