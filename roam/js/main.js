import * as THREE from 'three';
import { buildTown, loadBillboard } from './world.js';
import { createHero, createNPC } from './character.js';
import { createControls } from './controls.js';

const $ = (id) => document.getElementById(id);

const home = $('home');
const loading = $('loading');
const loadingFill = $('loadingFill');
const loadingText = $('loadingText');
const hud = $('hud');
const canvas = $('gameCanvas');
const actionState = $('actionState');

let renderer, scene, camera, controls, hero, npc, clock;
let running = false;
let started = false;

function setProgress(p, text) {
  loadingFill.style.width = `${p}%`;
  if (text) loadingText.textContent = text;
}

function initThree() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 800);

  clock = new THREE.Clock();
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

async function start() {
  if (started) return;
  started = true;

  home.classList.add('hidden');
  loading.classList.remove('hidden');
  canvas.classList.remove('hidden');
  setProgress(10, '初始化渲染器…');

  initThree();

  setProgress(25, '构建商店街…');
  buildTown(scene);

  setProgress(45, '加载主角 凛玄…');
  hero = await createHero();
  window.__hero = hero;
  hero.root.position.set(0, 0, 4);
  scene.add(hero.root);

  setProgress(75, '加载 NPC 吸血鬼…');
  npc = await createNPC();
  npc.root.position.set(6, 0, -12);
  npc.root.rotation.y = Math.PI * 0.8;
  scene.add(npc.root);

  setProgress(92, '摆放广告牌…');
  await loadBillboard(scene);

  const isMobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  controls = createControls(camera, canvas, { isMobile });

  if (isMobile) {
    document.body.classList.add('is-mobile');
    const mobile = $('mobileControls');
    mobile.classList.remove('hidden');
    controls.setupJoystick($('joystick'), $('joystickKnob'));
    $('btnAttack').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      controls.requestAttack();
    });
    $('btnGreet').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      controls.requestGreet();
    });
    $('btnView').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      controls.resetView();
    });
  } else {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') controls.requestAttack();
      if (e.code === 'KeyG') controls.requestGreet();
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) controls.requestAttack();
    });
  }

  setProgress(100, '世界已就绪');
  setTimeout(() => {
    loading.classList.add('hidden');
    hud.classList.remove('hidden');
    running = true;
    clock.start();
    animate();
  }, 350);
}

function animate() {
  if (!running) return;
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const moving = controls.update(hero.root, dt);

  if (controls.consumeAttack()) {
    hero.playAttack();
  } else if (controls.consumeGreet()) {
    hero.playGreet();
  } else if (hero.state !== 'attack' && hero.state !== 'greet') {
    // while a one-shot animation plays, let it finish on its own
    if (moving) {
      if (hero.state !== 'walk') hero.playWalk();
    } else {
      if (hero.state !== 'idle') hero.playIdle();
    }
  }

  hero.update(dt);
  npc.update(dt);

  // NPC slowly turns to face the player
  const dx = hero.root.position.x - npc.root.position.x;
  const dz = hero.root.position.z - npc.root.position.z;
  const targetYaw = Math.atan2(dx, dz);
  let diff = targetYaw - npc.root.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  npc.root.rotation.y += diff * Math.min(1, dt * 1.2);

  actionState.textContent = ({ idle: '待机', walk: '行走', attack: '挥剑', greet: '打招呼' })[hero.state] || hero.state;

  renderer.render(scene, camera);
}

$('startBtn').addEventListener('click', start);
