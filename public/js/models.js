// نماذج مبنية من الصناديق: الجنود والأسلحة مع الأزياء والتمويه
import * as THREE from 'three';
import { SKINS, CAMOS, TEAM_COLORS } from '/shared/config.js';

const LITE = new URLSearchParams(location.search).has('lite');
const mat = color => new THREE.MeshLambertMaterial({ color });
const box = (w, h, d, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
};

const camoCache = {};
export function camoMaterial(id) {
  if (camoCache[id]) return camoCache[id];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const [first, ...rest] = (CAMOS[id] || CAMOS.black).colors;
  g.fillStyle = first; g.fillRect(0, 0, 64, 64);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rest[i % rest.length];
    g.fillRect(rnd() * 64, rnd() * 64, 6 + rnd() * 22, 3 + rnd() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return (camoCache[id] = new THREE.MeshLambertMaterial({ map: tex }));
}

export function gunModel(weapon, camo) {
  const g = new THREE.Group(), m = camoMaterial(camo), dark = mat('#151515');
  const len = { rifle: 0.6, smg: 0.42, sniper: 0.85, shotgun: 0.65, pistol: 0.24 }[weapon] || 0.5;
  g.add(box(0.07, 0.11, len, m, 0, 0, -len / 2));
  g.add(box(0.03, 0.03, len * 0.6, dark, 0, 0.02, -len - len * 0.25));
  g.add(box(0.05, 0.15, 0.07, dark, 0, -0.11, -0.06));
  if (weapon !== 'pistol') g.add(box(0.05, 0.18, 0.09, m, 0, -0.13, -len * 0.55), box(0.06, 0.1, 0.18, m, 0, -0.03, 0.09));
  if (weapon === 'sniper') g.add(box(0.06, 0.06, 0.26, dark, 0, 0.1, -len / 2));
  if (!LITE) {
    g.add(box(0.02, 0.05, 0.02, dark, 0, 0.08, -len * 0.9)); // المنظار الأمامي
    g.add(box(0.075, 0.03, len * 0.5, dark, 0, 0.07, -len * 0.4)); // السكة
    if (weapon !== 'pistol') g.add(box(0.04, 0.04, 0.1, dark, 0, 0.02, -len * 1.45)); // الفوهة
  }
  return g;
}

function nameTag(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.font = 'bold 28px system-ui'; g.textAlign = 'center';
  g.fillStyle = '#000a'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = color; g.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(1.3, 0.24, 1);
  s.position.y = 2.15;
  return s;
}

// الوجه نحو المحور -Z
export function soldier(info, teamMode, friendly) {
  const skin = SKINS[info.skin] || SKINS.desert;
  const accent = teamMode ? TEAM_COLORS[info.team] : '#f59e0b';
  const root = new THREE.Group(), body = new THREE.Group();
  const legs = mat(skin.legs), torso = mat(skin.body);
  body.add(box(0.22, 0.75, 0.25, legs, -0.14, 0.375), box(0.22, 0.75, 0.25, legs, 0.14, 0.375));
  body.add(box(0.6, 0.7, 0.32, torso, 0, 1.1));
  body.add(box(0.62, 0.14, 0.34, mat(accent), 0, 1.25)); // شارة الفريق
  body.add(box(0.32, 0.3, 0.32, mat('#d6a37c'), 0, 1.6), box(0.38, 0.14, 0.38, torso, 0, 1.77));
  body.add(box(0.14, 0.5, 0.14, torso, -0.38, 1.15), box(0.14, 0.5, 0.14, torso, 0.38, 1.15));
  // تفاصيل الجندي (ما تبانش في النسخة الخفيفة)
  if (!LITE) {
    const dark = mat('#1c1c1c'), vest = mat(new THREE.Color(skin.legs).multiplyScalar(0.6));
    for (const x of [-0.14, 0.14]) body.add(box(0.24, 0.16, 0.34, dark, x, 0.08, -0.03), box(0.24, 0.09, 0.28, dark, x, 0.42)); // الصباط والركبة
    for (const x of [-0.38, 0.38]) body.add(box(0.15, 0.13, 0.15, dark, x, 0.84), box(0.2, 0.14, 0.22, vest, x, 1.4)); // اليدين والكتف
    body.add(box(0.5, 0.38, 0.06, vest, 0, 1.03, -0.19), box(0.62, 0.09, 0.34, dark, 0, 0.79)); // الدرع والحزام
    for (const x of [-0.14, 0, 0.14]) body.add(box(0.11, 0.13, 0.06, dark, x, 0.93, -0.23)); // الجيوب
    body.add(box(0.42, 0.45, 0.18, vest, 0, 1.13, 0.25)); // الساك
    body.add(box(0.26, 0.07, 0.02, mat('#38bdf8'), 0, 1.63, -0.17), box(0.4, 0.05, 0.44, torso, 0, 1.71, -0.02)); // النظارات والخوذة
  }
  const gun = gunModel(info.primary, info.camo);
  gun.position.set(0.24, 1.2, -0.15);
  body.add(gun);
  root.add(body);
  if (friendly) root.add(nameTag(info.name, accent));
  root.userData = { body, gun };
  return root;
}
