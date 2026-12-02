(async () => {
  const M = window.MELEE, out = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const press = id => { const el = document.getElementById(id);
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); };
  const snap = () => { const s = M.Battle.state(), f = s.fighters;
    return { ph: s.phase, hp: [f[0].hp, f[1].hp], en: [Math.round(f[0].energy), Math.round(f[1].energy)],
      st: [f[0].state, f[1].state], x: [Math.round(f[0].x), Math.round(f[1].x)],
      z: [Math.round(f[0].z), Math.round(f[1].z)], combo: f[0].maxCombo || 0, hs: +s.hitstop.toFixed(3) }; };
  const close = () => { const s = M.Battle.state();
    s.fighters[0].x = s.fighters[1].x - 110; s.fighters[0].z = s.fighters[1].z; };

  let t = 0;
  while (M.Battle.state() && M.Battle.state().phase !== 'fight' && t < 8000) { await wait(100); t += 100; }
  out.push(['phase=fight', snap()]);

  close(); press('btnAtk'); await wait(400);
  out.push(['atk x1', snap()]);

  for (let i = 0; i < 4; i++) { close(); press('btnAtk'); await wait(300); }
  out.push(['atk x5', snap()]);

  const s = M.Battle.state(); s.fighters[0].energy = 100;
  close(); press('btnSp'); await wait(1800);
  out.push(['special', snap()]);

  M.Battle.state().fighters[1].hp = 60;
  for (let i = 0; i < 12; i++) { close(); press('btnAtk'); await wait(250); }
  out.push(['after-ko-attempts', snap()]);
  await wait(2500);
  out.push(['end', snap(), document.getElementById('ovResult').classList.contains('on'),
            document.getElementById('resTitle').textContent]);
  return JSON.stringify(out, null, 1);
})()
