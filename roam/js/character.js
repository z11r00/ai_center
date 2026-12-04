import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const texLoader = new THREE.TextureLoader();
const fbxLoader = new FBXLoader();

function loadTex(path, srgb = false) {
  const t = texLoader.load(path);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Find the named mesh inside an FBX; FBXLoader often places the real geometry
// under a child of the root. We search by exact name, then by type.
function findMesh(root, exactName) {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isMesh && o.name === exactName) found = o;
  });
  if (found) return found;
  root.traverse((o) => { if (!found && o.isMesh) found = o; });
  return found;
}

// Rebind textures. All character FBX textures are replaced by local PNG files.
function rebindCharacterTextures(root, dir, files) {
  const map = loadTex(`${dir}/${files.map}`, true);
  const normal = loadTex(`${dir}/${files.normal}`);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m) return;
      m.map = map;
      m.normalMap = normal;
      m.metalness = 0.05;
      m.roughness = 0.72;
      m.needsUpdate = true;
    });
  });
}

function pickClip(clips, keyword) {
  return clips.find((c) => c.name.toLowerCase().includes(keyword)) || null;
}

/**
 * Load a character from FBX.
 * opts: { url, texDir, texFiles, scale, modelName, yOffset }
 */
export async function loadCharacter(opts) {
  const fbx = await fbxLoader.loadAsync(opts.url);
  const root = fbx;

  const mesh = findMesh(root, opts.modelName);
  if (!mesh) console.warn('[character] no mesh found in', opts.url);

  rebindCharacterTextures(root, opts.texDir, opts.texFiles);

  root.scale.setScalar(opts.scale ?? 1);
  root.position.y = opts.yOffset ?? 0;

  // FBX meshes cast/receive shadows
  root.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  const mixer = new THREE.AnimationMixer(root);
  const clips = fbx.animations || [];
  const actions = {};
  const idleKey = opts.idleKey || 'idle';
  const walkKey = opts.walkKey || 'walk';
  const atkKey = opts.atkKey || 'attck';

  const idleClip = pickClip(clips, idleKey);
  const walkClip = pickClip(clips, walkKey);
  const atkClip = pickClip(clips, atkKey);
  const greetClip = pickClip(clips, 'rest'); // Armature|..._Rest|Base Layer

  if (idleClip) actions.idle = mixer.clipAction(idleClip);
  if (walkClip) actions.walk = mixer.clipAction(walkClip);
  if (atkClip) actions.attack = mixer.clipAction(atkClip);
  if (greetClip) actions.greet = mixer.clipAction(greetClip);

  console.log('[character]', opts.url, 'clips:', clips.map((c) => c.name), '->',
    Object.keys(actions));

  // play idle by default
  let current = null;
  if (actions.idle) {
    actions.idle.play();
    current = actions.idle;
  } else if (clips.length) {
    current = mixer.clipAction(clips[0]);
    current.play();
  }

  const api = {
    root, mixer, actions, clips,
    get object() { return root; },
    update(dt) { mixer.update(dt); },
    playIdle() { switchTo(actions.idle, 0.35); },
    playWalk() { switchTo(actions.walk, 0.25); },
    playAttack() { playOnce(actions.attack); },
    playGreet() { playOnce(actions.greet); },
    get state() {
      if (current === actions.attack) return 'attack';
      if (current === actions.greet) return 'greet';
      if (current === actions.walk) return 'walk';
      return 'idle';
    }
  };

  function playOnce(a) {
    if (!a) return;
    a.reset();
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    a.fadeIn(0.12).play();
    current = a;
    mixer.addEventListener('finished', onFinished);
  }

  function switchTo(next, fade) {
    if (!next || next === current) return;
    mixer.removeEventListener('finished', onFinished);
    next.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(fade).play();
    if (current) current.fadeOut(fade);
    current = next;
  }
  function onFinished(e) {
    if (e.action === actions.attack || e.action === actions.greet) {
      mixer.removeEventListener('finished', onFinished);
      api.playIdle();
    }
  }

  return api;
}

export function createHero() {
  return loadCharacter({
    url: 'assets/shigurui/lingxuan.fbx',
    texDir: 'assets/shigurui',
    texFiles: {
      map: 'Hero009_Skin04_512.png',
      normal: 'Hero009_Skin04_512_N.png'
    },
    modelName: 'Hero009_Skin04_Choose_Model',
    scale: 0.62,
    yOffset: 0
  });
}

export function createNPC() {
  return loadCharacter({
    url: 'assets/vampire/Hero090_Skin01_Choose.fbx',
    texDir: 'assets/vampire',
    texFiles: {
      map: 'Hero090_Skin01_512.png',
      normal: 'Hero090_Skin01_512_N.png'
    },
    modelName: 'Hero090_Skin01_Choose_Model',
    scale: 0.62,
    yOffset: 0
  });
}
