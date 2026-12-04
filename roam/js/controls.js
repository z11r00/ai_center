import * as THREE from 'three';

export function createControls(camera, domElement, opts = {}) {
  const state = {
    keys: {},
    joystick: { x: 0, y: 0 },   // normalized, y>0 = forward
    yaw: 0,
    pitch: 0.28,
    dist: 7.5,
    dragging: false,
    lastX: 0,
    lastY: 0,
    isMobile: !!opts.isMobile
  };

  const SPEED = 7;

  // ---------- desktop: keyboard ----------
  window.addEventListener('keydown', (e) => {
    state.keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

  // ---------- desktop: mouse drag to orbit ----------
  domElement.addEventListener('mousedown', (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => { state.dragging = false; });
  window.addEventListener('mousemove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    applyLook(dx, dy);
  });
  domElement.addEventListener('wheel', (e) => {
    state.dist = THREE.MathUtils.clamp(state.dist + e.deltaY * 0.006, 4, 16);
  }, { passive: true });

  // ---------- mobile: touch look on the canvas ----------
  let lookPointer = null;
  domElement.addEventListener('pointerdown', (e) => {
    if (!state.isMobile || e.pointerType !== 'touch') return;
    lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  domElement.addEventListener('pointermove', (e) => {
    if (!lookPointer || e.pointerId !== lookPointer.id) return;
    applyLook(e.clientX - lookPointer.x, e.clientY - lookPointer.y);
    lookPointer.x = e.clientX;
    lookPointer.y = e.clientY;
  });
  const endLook = (e) => {
    if (lookPointer && e.pointerId === lookPointer.id) lookPointer = null;
  };
  domElement.addEventListener('pointerup', endLook);
  domElement.addEventListener('pointercancel', endLook);

  function applyLook(dx, dy) {
    state.yaw -= dx * 0.005;
    state.pitch = THREE.MathUtils.clamp(state.pitch + dy * 0.004, -0.1, 1.1);
  }

  // ---------- mobile: virtual joystick ----------
  function setupJoystick(baseEl, knobEl) {
    if (!baseEl || !knobEl) return;
    const radius = baseEl.clientWidth * 0.5 - knobEl.clientWidth * 0.5;
    let activeId = null;

    const update = (e) => {
      const r = baseEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const len = Math.hypot(dx, dy);
      const max = r.width * 0.42;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
      state.joystick.x = THREE.MathUtils.clamp(dx / max, -1, 1);
      state.joystick.y = THREE.MathUtils.clamp(-dy / max, -1, 1); // up = forward
    };
    const reset = () => {
      knobEl.style.transform = 'translate(0px, 0px)';
      state.joystick.x = 0;
      state.joystick.y = 0;
      activeId = null;
    };
    baseEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      activeId = e.pointerId;
      baseEl.setPointerCapture(e.pointerId);
      update(e);
    });
    baseEl.addEventListener('pointermove', (e) => {
      if (activeId !== e.pointerId) return;
      e.preventDefault();
      update(e);
    });
    const up = (e) => {
      if (activeId === e.pointerId) reset();
    };
    baseEl.addEventListener('pointerup', up);
    baseEl.addEventListener('pointercancel', up);
  }

  const moveVec = new THREE.Vector3();
  let attackRequested = false;
  let greetRequested = false;

  return {
    state,
    setupJoystick,
    consumeAttack() {
      const v = attackRequested;
      attackRequested = false;
      return v;
    },
    requestAttack() { attackRequested = true; },
    consumeGreet() {
      const v = greetRequested;
      greetRequested = false;
      return v;
    },
    requestGreet() { greetRequested = true; },
    resetView() {
      state.yaw = 0;
      state.pitch = 0.28;
      state.dist = 7.5;
    },
    // update player transform + camera; returns moving state
    update(player, dt) {
      const k = state.keys;
      let fx = 0, fz = 0;
      if (k['KeyW'] || k['ArrowUp']) fz += 1;
      if (k['KeyS'] || k['ArrowDown']) fz -= 1;
      if (k['KeyA'] || k['ArrowLeft']) fx -= 1;
      if (k['KeyD'] || k['ArrowRight']) fx += 1;

      // mobile joystick
      fx += state.joystick.x;
      fz += state.joystick.y;

      const moving = fx !== 0 || fz !== 0;
      if (moving) {
        const sin = Math.sin(state.yaw);
        const cos = Math.cos(state.yaw);
        const wx = fx * cos - fz * sin;
        const wz = -fx * sin - fz * cos;
        moveVec.set(wx, 0, wz).normalize().multiplyScalar(SPEED * dt);
        player.position.add(moveVec);
        player.rotation.y = Math.atan2(wx, wz);
      }

      player.position.x = THREE.MathUtils.clamp(player.position.x, -140, 140);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -140, 140);

      const cy = Math.cos(state.pitch);
      const ox = Math.sin(state.yaw) * cy * state.dist;
      const oy = Math.sin(state.pitch) * state.dist;
      const oz = Math.cos(state.yaw) * cy * state.dist;
      camera.position.set(
        player.position.x + ox,
        player.position.y + oy + 1.7,
        player.position.z + oz
      );
      camera.lookAt(player.position.x, player.position.y + 1.2, player.position.z);

      return moving;
    }
  };
}
