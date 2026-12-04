import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const texLoader = new THREE.TextureLoader();
const fbxLoader = new FBXLoader();

function pbrTex(name, srgb = false) {
  const t = texLoader.load(`assets/store/${name}`);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Build the procedural town: ground, road, buildings, lamps, sky/fog.
export function buildTown(scene) {
  // ----- sky & fog -----
  scene.background = new THREE.Color(0x1a2733);
  scene.fog = new THREE.FogExp2(0x1a2733, 0.009);

  // ----- ground -----
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3a3f3d, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // subtle grid lines on the ground
  const grid = new THREE.GridHelper(400, 80, 0x555b56, 0x454a47);
  grid.position.y = 0.01;
  grid.material.opacity = 0.35;
  grid.material.transparent = true;
  scene.add(grid);

  // ----- main road (cross) -----
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x232528, roughness: 1 });
  const road1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 300), roadMat);
  road1.rotation.x = -Math.PI / 2;
  road1.position.y = 0.02;
  road1.receiveShadow = true;
  scene.add(road1);
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(300, 14), roadMat);
  road2.rotation.x = -Math.PI / 2;
  road2.position.y = 0.021;
  road2.receiveShadow = true;
  scene.add(road2);

  // ----- buildings along the street -----
  const palette = [0x4a4f52, 0x55504a, 0x3f464c, 0x5a534c, 0x464b4f];
  const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
  const buildings = new THREE.InstancedMesh(buildingGeo, buildingMat, 60);
  const dummy = new THREE.Object3D();
  let bi = 0;
  const rand = seeded(20261204);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 15; i++) {
      const z = -130 + i * 18 + rand() * 4;
      const x = side * (18 + rand() * 7);
      const w = 9 + rand() * 6;
      const h = 8 + rand() * 22;
      const d = 10 + rand() * 8;
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = (rand() - 0.5) * 0.08;
      dummy.updateMatrix();
      buildings.setMatrixAt(bi, dummy.matrix);
      buildings.setColorAt(bi, new THREE.Color(palette[Math.floor(rand() * palette.length)]));
      bi++;
    }
    for (let i = 0; i < 15; i++) {
      const x = -130 + i * 18 + rand() * 4;
      const z = side * (18 + rand() * 7);
      if (Math.abs(x) < 12) continue;
      const w = 10 + rand() * 8;
      const h = 8 + rand() * 20;
      const d = 9 + rand() * 6;
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = (rand() - 0.5) * 0.08;
      dummy.updateMatrix();
      buildings.setMatrixAt(bi, dummy.matrix);
      buildings.setColorAt(bi, new THREE.Color(palette[Math.floor(rand() * palette.length)]));
      bi++;
    }
  }
  buildings.count = bi;
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  scene.add(buildings);

  // ----- lamps -----
  const lampGeo = new THREE.CylinderGeometry(0.09, 0.12, 5, 8);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, metalness: 0.6, roughness: 0.5 });
  const bulbGeo = new THREE.SphereGeometry(0.28, 12, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  for (let i = -6; i <= 6; i++) {
    const z = i * 22;
    [-1, 1].forEach((side) => {
      const pole = new THREE.Mesh(lampGeo, lampMat);
      pole.position.set(side * 8.5, 2.5, z);
      pole.castShadow = true;
      scene.add(pole);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(side * 8.5, 5.1, z);
      scene.add(bulb);
      const light = new THREE.PointLight(0xffc07a, 6, 22, 2);
      light.position.copy(bulb.position);
      scene.add(light);
    });
  }

  // ----- lights -----
  const hemi = new THREE.HemisphereLight(0xa8bccb, 0x3a3a34, 2.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe6c0, 2.2);
  sun.position.set(40, 80, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  sun.shadow.camera.far = 250;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  return { ground, buildings };
}

// Load the store billboard FBX and bind its independent PBR textures.
export async function loadBillboard(scene) {
  const fbx = await fbxLoader.loadAsync('assets/store/广告牌1.FBX');

  const baseColor = pbrTex('广告牌1_01 - Default_BaseColor.png', true);
  const emissive = pbrTex('广告牌1_01 - Default_Emissive.png', true);
  const metalness = pbrTex('广告牌1_01 - Default_Metallic.png');
  const normal = pbrTex('广告牌1_01 - Default_Normal.png');
  const roughness = pbrTex('广告牌1_01 - Default_Roughness.png');
  const wallBase = pbrTex('广告牌1_Wall Paint_BaseColor.png', true);

  fbx.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m) return;
      m.map = baseColor;
      m.normalMap = normal;
      m.roughnessMap = roughness;
      m.metalnessMap = metalness;
      m.emissiveMap = emissive;
      m.emissive = new THREE.Color(0x333333);
      m.roughness = 0.8;
      m.metalness = 0.3;
      m.needsUpdate = true;
    });
    o.castShadow = true;
    o.receiveShadow = true;
  });

  // FBX geometry is centimeter-scale (~±228) -> scale to ~2.3 world units
  fbx.scale.setScalar(0.01);

  // place it along the main street, facing the road
  fbx.position.set(-10.5, 0, 8);
  fbx.rotation.y = Math.PI / 2;

  // add a couple of copies for a livelier street
  const clone = fbx.clone(true);
  clone.position.set(10.5, 0, -22);
  clone.rotation.y = -Math.PI / 2;
  scene.add(clone);

  scene.add(fbx);
  return fbx;
}

function seeded(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
