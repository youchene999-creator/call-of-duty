// بناء الخريطة والمؤثرات البصرية
import * as THREE from 'three';
import { MAPS } from '/shared/maps.js';
import { bounds } from '/shared/physics.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 300);
export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: !new URLSearchParams(location.search).has('lite') });
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.add(new THREE.HemisphereLight('#ffffff', '#444455', 1.8));
const sun = new THREE.DirectionalLight('#fff2d0', 1.4);
sun.position.set(10, 20, 6);
scene.add(sun);

// ---------- جودة الرسوم ----------
// res: دقة العرض، shadow: حجم خريطة الظلال، tex: ملمس، pbr: مواد واقعية
const LEVELS = {
  ['very '.repeat(31) + 'low']: { res: 0.08, flat: true },
  ['very '.repeat(14) + 'low']: { res: 0.12, flat: true },
  'very very very very low': { res: 0.2, flat: true },
  'very very very low': { res: 0.3, flat: true },
  'very very low': { res: 0.4 },
  'very low': { res: 0.5 },
  'low': { res: 0.75, edges: true },
  'medium': { res: 1, edges: true, tex: 64 },
  'high': { res: 1.25, edges: true, tex: 128, shadow: 1024 },
  'very high': { res: 1.5, tex: 256, shadow: 2048, fog: true },
  'ultra': { res: 2, tex: 512, shadow: 2048, fog: true, pbr: true },
  'very ultra': { res: 2, tex: 1024, shadow: 4096, fog: true, pbr: true },
  ['very '.repeat(10) + 'ultra']: { res: 2.5, sharp: true, tex: 2048, shadow: 8192, edges: true, fog: true, pbr: true },
};
let quality = new URLSearchParams(location.search).has('lite') ? 'very low' : 'medium'; // كل لاعب يدخل يبدا بـ medium

function noise(size, rx, ry) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#ddd';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size / 12; i++) {
    const v = 150 + Math.random() * 105 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  g.strokeStyle = '#999';
  g.strokeRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function material(color, rx, ry) {
  const q = LEVELS[quality];
  const opts = { color, map: q.tex ? noise(q.tex, rx, ry) : null };
  if (q.flat || (quality === 'very low' && new URLSearchParams(location.search).has('lite'))) return new THREE.MeshBasicMaterial(opts);
  return q.pbr ? new THREE.MeshStandardMaterial({ ...opts, roughness: 0.8, metalness: 0.1 }) : new THREE.MeshLambertMaterial(opts);
}

function resize() {
  if (LEVELS[quality].sharp) renderer.setPixelRatio(LEVELS[quality].res);
  else renderer.setPixelRatio(Math.min(devicePixelRatio * Math.min(1, LEVELS[quality].res), LEVELS[quality].res));
  // دقة الشاشة المختارة في الإعدادات
  let height = 0;
  try { height = +(localStorage.getItem(new URLSearchParams(location.search).has('lite') ? 'height-lite' : 'height') ?? (new URLSearchParams(location.search).has('lite') ? 382 : 0)); } catch {}
  if (height) renderer.setPixelRatio(Math.min(2, height / innerHeight));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function applyShadows() {
  const on = !!LEVELS[quality].shadow;
  scene.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = on; });
}
function applyLight() {
  const size = Math.min(LEVELS[quality].shadow || 0, renderer.capabilities.maxTextureSize);
  renderer.shadowMap.enabled = !!size;
  sun.castShadow = !!size;
  if (size) {
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 80 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.001;
  }
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}
setInterval(applyShadows, 1000); // للجنود الذين ينضمون لاحقًا

let mapId;
let level = new THREE.Group();
scene.add(level);

export function loadMap(id) {
  const map = MAPS[id];
  const q = LEVELS[quality];
  mapId = id;
  level.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  scene.remove(level);
  level = new THREE.Group();
  scene.add(level);
  scene.background = new THREE.Color(map.sky);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(...map.size), material(map.floor, map.size[0] / 4, map.size[1] / 4));
  floor.rotation.x = -Math.PI / 2;
  level.add(floor);
  scene.fog = q.fog ? new THREE.Fog(map.sky, 25, 110) : null;
  if (!q.tex && q.edges) level.add(new THREE.GridHelper(Math.max(...map.size), Math.max(...map.size) / 2, '#333333', '#555555').translateY(0.01));
  for (const [x, z, w, h, d, color] of map.boxes) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, material(color, Math.max(w, d) / 3, h / 3));
    mesh.position.set(x, h / 2, z);
    if (q.edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#1f1f1f' })));
    level.add(mesh);
  }
  applyShadows();
  return { map, boxes: map.boxes.map(bounds) };
}

const effects = [];
function effect(obj, life, grow = 0, vel = null) {
  scene.add(obj);
  effects.push({ obj, life, grow, vel });
}
export function tracer(from, to) {
  const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
  const way = end.clone().sub(start), dist = way.length();
  const dir = way.normalize();
  // الرصاصة: أسطوانة مضيئة تطير من السلاح إلى الهدف
  const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false }));
  bullet.position.copy(start);
  bullet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const life = Math.max(0.15, Math.min(0.6, dist / 55));
  effect(bullet, life, 0, dir.clone().multiplyScalar(dist / life));
  // أثر الرصاصة
  effect(new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), new THREE.LineBasicMaterial({ color: '#ffb347' })), 0.25);
  // وميض الفوهة والشرارة عند الإصابة
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
  flash.position.copy(start);
  effect(flash, 0.1);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff7a1a' }));
  spark.position.copy(end);
  effect(spark, 0.35);
}
export function explosion(p) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.8 }));
  ball.position.set(...p);
  effect(ball, 0.35, 25);
}
export function stepEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.life -= dt;
    if (e.vel) e.obj.position.addScaledVector(e.vel, dt);
    if (e.grow) e.obj.scale.addScalar(e.grow * dt);
    if (e.life <= 0) {
      scene.remove(e.obj);
      e.obj.geometry.dispose(); e.obj.material.dispose();
      effects.splice(i, 1);
    }
  }
}

// قائمة الجودة تحت حساسية الفأرة
const label = document.createElement('label');
label.textContent = 'جودة الرسوم ';
const select = document.createElement('select');
select.autocomplete = 'off'; // المتصفح ما يرجعش الاختيار القديم
const LITE_LEVELS = ['very low', 'low', 'medium', 'high', 'very high', 'ultra', 'very ultra'];
for (const name of new URLSearchParams(location.search).has('lite') ? LITE_LEVELS : Object.keys(LEVELS)) select.add(new Option(name, name, false, name === quality));
label.append(select);
document.getElementById('sens').closest('label').after(label);
select.onchange = () => {
  quality = select.value;
  try { localStorage.setItem('gfx', quality); } catch {}
  resize();
  applyLight();
  if (mapId) loadMap(mapId);
};
applyLight();
