// بوتات بسيطة للتدرّب: تبحث عن أقرب عدو مرئي وتطلق عليه، وإلا تتجول
import { WEAPONS, PLAYER } from '../shared/config.js';
import { move, rayWorld } from '../shared/physics.js';

const eyeOf = p => [p.pos.x, p.pos.y + (p.crouch ? 1.05 : 1.62), p.pos.z];

// صعوبة البوتات: رد الفعل، عدم الدقة، التوقف بين الطلقات، السرعة، مدى الرؤية
const LEVELS = {
  easy: { react: 1.6, spread: 0.32, pause: 1.2, speed: 0.65, range: 18 },
  medium: { react: 0.9, spread: 0.18, pause: 0.5, speed: 0.85, range: 28 },
  hard: { react: 0.3, spread: 0.06, pause: 0.1, speed: 1.15, range: 45 },
  expert: { react: 0.15, spread: 0.025, pause: 0, speed: 1.3, range: 60 },
};

export function thinkBot(room, p, dt, t) {
  const level = Object.hasOwn(LEVELS, room.botLevel) ? LEVELS[room.botLevel] : LEVELS.medium;
  const b = p.bot, w = WEAPONS[p.weapon];
  const from = eyeOf(p);
  let target = null, best = level.range;
  for (const q of room.players.values()) {
    if (!q.alive || !room.enemies(p, q)) continue;
    const to = eyeOf(q).map((v, i) => v - from[i]), dist = Math.hypot(...to);
    if (dist < best && rayWorld(from, to.map(v => v / dist), room.boxes) >= dist - 0.3) { best = dist; target = q; }
  }
  if (!target) { b.seen = 0; } else if (!b.seen) b.seen = t;

  if (!b.goal || t > b.think || Math.hypot(b.goal[0] - p.pos.x, b.goal[1] - p.pos.z) < 1) {
    const points = room.map.spawns.flat();
    b.goal = points[Math.floor(Math.random() * points.length)];
    if (Math.random() < 0.4) b.goal = [0, (Math.random() - 0.5) * 14];
    b.think = t + 3 + Math.random() * 3;
    b.strafe = Math.random() < 0.5 ? -1 : 1;
  }
  let dx = b.goal[0] - p.pos.x, dz = b.goal[1] - p.pos.z;
  if (target) {
    const tx = target.pos.x - p.pos.x, tz = target.pos.z - p.pos.z;
    dx = -tz * b.strafe; dz = tx * b.strafe;
    p.yaw = Math.atan2(-tx, -tz);
  } else if (dx || dz) p.yaw = Math.atan2(-dx, -dz);

  const len = Math.hypot(dx, dz) || 1, speed = (target ? 2.2 : 3.6) * level.speed;
  const v = { x: dx / len * speed, y: (b.vy || 0) - PLAYER.gravity * dt, z: dz / len * speed };
  const bx = p.pos.x, bz = p.pos.z;
  const grounded = move(p.pos, v, dt, PLAYER.height, room.boxes);
  b.vy = v.y;
  if (grounded && Math.hypot(p.pos.x - bx, p.pos.z - bz) < speed * dt * 0.3) {
    b.vy = PLAYER.jump; b.strafe *= -1; b.think = t + 0.6;
  }

  // زمن رد الفعل وعدم الدقة يجعلان البوت قابلًا للهزيمة
  if (!target || t - b.seen < level.react) return;
  if (p.ammo[p.weapon] <= 0) return room.reload(p);
  if (t < p.nextShot + (b.pause || 0)) return;
  b.pause = Math.random() * level.pause;
  const aim = [target.pos.x, target.pos.y + 1.1, target.pos.z].map((v2, i) => v2 - from[i]);
  const dist = Math.hypot(...aim);
  const dir = aim.map(v2 => v2 / dist + (Math.random() - 0.5) * level.spread);
  p.pitch = Math.asin(aim[1] / dist);
  room.fire(p, eyeOf(p), Array.from({ length: w.pellets }, () => dir));
}
