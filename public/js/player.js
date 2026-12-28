// اللاعب المحلي: الحركة، الكاميرا، التصويب، الإطلاق، الارتداد
import * as THREE from 'three';
import { WEAPONS, PLAYER } from '/shared/config.js';
import { move, fits } from '/shared/physics.js';
import { camera } from './world.js';
import { gunModel } from './models.js';
import { profile } from './profile.js';
import { send } from './net.js';
import * as audio from './audio.js';

export const me = {
  pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0,
  alive: false, grounded: true, crouch: false, ads: false, hp: 100,
  primary: 'rifle', weapon: 'rifle', ammo: {}, nades: 2, reloadUntil: 0, nextShot: 0,
};
export const keys = {};
export const mouse = { down: false, right: false };
let gun = null, gunKey = '', kick = 0;

export function spawn(m) {
  Object.assign(me.pos, m.pos);
  me.vel = { x: 0, y: 0, z: 0 };
  me.yaw = m.yaw; me.pitch = 0;
  me.alive = true; me.crouch = false; me.hp = 100;
  me.primary = me.weapon = m.primary;
  me.ammo = { [m.primary]: WEAPONS[m.primary].mag, pistol: WEAPONS.pistol.mag };
  me.reloadUntil = 0; me.nades = 2;
  mouse.down = mouse.right = false;
  delete keys.KeyC;
}

export function look(dx, dy) {
  const k = 0.0022 * profile.sens * (camera.fov / 75);
  me.yaw -= dx * k;
  me.pitch = Math.max(-1.5, Math.min(1.5, me.pitch - dy * k));
}

export function switchTo(weapon) {
  if (me.weapon === weapon) return;
  me.weapon = weapon; me.reloadUntil = 0;
  me.nextShot = performance.now() / 1000 + 0.35;
}

export function reload() {
  const w = WEAPONS[me.weapon], t = performance.now() / 1000;
  if (!me.alive || t < me.reloadUntil || me.ammo[me.weapon] >= w.mag) return;
  me.reloadUntil = t + w.reload;
  send({ t: 'reload' });
  audio.click();
}

const direction = (yaw, pitch) => new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

export function throwNade() {
  if (!me.alive || me.nades <= 0) return;
  me.nades--;
  send({ t: 'nade', o: camera.position.toArray(), d: direction(me.yaw, me.pitch).toArray() });
}

function shoot(t) {
  const w = WEAPONS[me.weapon];
  if (t < me.nextShot || t < me.reloadUntil) return;
  if (me.ammo[me.weapon] <= 0) return reload();
  me.nextShot = t + 60 / w.rpm;
  me.ammo[me.weapon]--;
  const speed = Math.hypot(me.vel.x, me.vel.z);
  const spread = (me.ads ? w.ads : w.spread) * (1 + speed / 8) * (me.grounded ? 1 : 2) * (me.crouch ? 0.7 : 1);
  const aim = direction(me.yaw, me.pitch);
  const d = Array.from({ length: w.pellets }, () => aim.clone()
    .add(new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * spread)).normalize().toArray());
  // أرسل الموضع أولًا ليتحقق الخادم من مصدر الطلقة
  sendState();
  send({ t: 'fire', o: camera.position.toArray(), d });
  me.pitch = Math.min(1.5, me.pitch + w.recoil * (me.ads ? 0.7 : 1));
  me.yaw += (Math.random() - 0.5) * w.recoil * 0.6;
  kick = 1;
  audio.shot(me.weapon);
  if (!w.auto) mouse.down = false;
}

export function sendState() {
  send({ t: 'state', p: [me.pos.x, me.pos.y, me.pos.z], yaw: me.yaw, pitch: me.pitch, c: me.crouch, w: me.weapon });
}

export function update(dt, boxes, active) {
  const t = performance.now() / 1000;
  const k = active ? keys : {};
  if (me.reloadUntil && t >= me.reloadUntil) { me.ammo[me.weapon] = WEAPONS[me.weapon].mag; me.reloadUntil = 0; }

  if (me.alive) {
    // الانحناء: لا تقف إذا كان فوقك عائق
    if (k.KeyC) me.crouch = true;
    else if (me.crouch && fits(me.pos, PLAYER.height, boxes)) me.crouch = false;
    me.ads = active && mouse.right && t >= me.reloadUntil;
    const f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
    const sprint = (k.ShiftLeft || k.ShiftRight) && f > 0 && !me.crouch && !me.ads;
    const speed = me.crouch ? PLAYER.crouchSpeed : sprint ? PLAYER.sprint : me.ads ? PLAYER.walk * 0.6 : PLAYER.walk;
    const n = Math.hypot(f, s) || 1;
    const tx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / n * speed;
    const tz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / n * speed;
    const a = Math.min(1, (me.grounded ? 14 : 3) * dt);
    me.vel.x += (tx - me.vel.x) * a;
    me.vel.z += (tz - me.vel.z) * a;
    if (k.Space && me.grounded) me.vel.y = PLAYER.jump;
    me.vel.y -= PLAYER.gravity * dt;
    me.grounded = move(me.pos, me.vel, dt, me.crouch ? PLAYER.crouch : PLAYER.height, boxes);
  }

  const eye = me.alive ? (me.crouch ? 1.05 : 1.62) : 0.4;
  const y = me.pos.y + eye;
  camera.position.set(me.pos.x, camera.position.y + (y - camera.position.y) * Math.min(1, 15 * dt), me.pos.z);
  if (Math.abs(camera.position.y - y) > 1) camera.position.y = y;
  camera.rotation.set(me.pitch, me.yaw, 0);
  if (active && me.alive && mouse.down) shoot(t);

  const w = WEAPONS[me.weapon];
  const fov = me.alive && me.ads ? w.adsFov : 75;
  camera.fov += (fov - camera.fov) * Math.min(1, 14 * dt);
  camera.updateProjectionMatrix();

  const key = me.weapon + profile.camo;
  if (key !== gunKey) {
    if (gun) camera.remove(gun);
    gun = gunModel(me.weapon, profile.camo);
    gunKey = key;
    camera.add(gun);
  }
  kick *= Math.pow(0.001, dt);
  const target = me.ads ? [0, -0.11, -0.25] : [0.22, -0.2, -0.3];
  gun.position.x += (target[0] - gun.position.x) * Math.min(1, 16 * dt);
  gun.position.y = target[1] - (t < me.reloadUntil ? 0.18 : 0);
  gun.position.z = target[2] + kick * 0.07;
  gun.rotation.x = t < me.reloadUntil ? -0.6 : kick * 0.08;
  gun.visible = me.alive && !(me.ads && me.weapon === 'sniper');
}
