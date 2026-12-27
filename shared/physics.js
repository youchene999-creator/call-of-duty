// تصادم AABB وإطلاق الأشعة (hitscan)، يستعمله العميل والخادم والبوتات
import { PLAYER } from './config.js';

export const bounds = ([x, z, w, h, d]) => ({ min: [x - w / 2, 0, z - d / 2], max: [x + w / 2, h, z + d / 2] });

const overlaps = (p, h, b) => {
  const r = PLAYER.radius;
  return p.x + r > b.min[0] && p.x - r < b.max[0] && p.y + h > b.min[1] && p.y < b.max[1] &&
         p.z + r > b.min[2] && p.z - r < b.max[2];
};

export const fits = (p, h, boxes) => !boxes.some(b => overlaps(p, h, b));

// يحرّك الجسم محورًا محورًا ويعيد true إذا كان واقفًا على سطح
export function move(p, v, dt, h, boxes) {
  let grounded = false;
  for (const [axis, i] of [['x', 0], ['z', 2], ['y', 1]]) {
    p[axis] += v[axis] * dt;
    for (const b of boxes) {
      if (!overlaps(p, h, b)) continue;
      if (axis === 'y') {
        if (v.y <= 0) { p.y = b.max[1]; grounded = true; } else p.y = b.min[1] - h;
        v.y = 0;
      } else {
        const r = PLAYER.radius;
        p[axis] = v[axis] > 0 ? b.min[i] - r - 0.001 : b.max[i] + r + 0.001;
      }
    }
  }
  if (p.y <= 0) { p.y = 0; v.y = 0; grounded = true; }
  return grounded;
}

// مسافة تقاطع الشعاع مع صندوق، أو Infinity
export function rayBox(o, d, b) {
  let near = 0, far = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-8) {
      if (o[i] < b.min[i] || o[i] > b.max[i]) return Infinity;
      continue;
    }
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i];
    if (a > c) [a, c] = [c, a];
    near = Math.max(near, a); far = Math.min(far, c);
    if (near > far) return Infinity;
  }
  return near;
}

export function rayWorld(o, d, boxes) {
  let t = d[1] < 0 ? -o[1] / d[1] : 200;
  for (const b of boxes) t = Math.min(t, rayBox(o, d, b));
  return Math.min(t, 200);
}
