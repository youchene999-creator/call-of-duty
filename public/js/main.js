// نقطة البداية: الإدخال، رسائل الشبكة، مزامنة اللاعبين، حلقة اللعبة
import * as THREE from 'three';
import { TEAM_COLORS, WEAPONS } from '/shared/config.js';
import { scene, camera, renderer, loadMap, tracer, explosion, stepEffects } from './world.js';
import { soldier } from './models.js';
import * as net from './net.js';
import * as hud from './hud.js';
import * as menu from './menu.js';
import * as audio from './audio.js';
import * as player from './player.js';
import * as touch from './touch.js';
import './settings.js';
import * as fx from './fx.js';
import { profile, save } from './profile.js';

const { $ } = hud;
const { me } = player;
const game = { id: 0, playing: false, mode: 'tdm', left: 0, score: [0, 0], roster: new Map(), others: new Map(), boxes: [] };
let locked = false, nadeMeshes = [];
loadMap('warehouse');
camera.position.set(0, 9, 17);
camera.rotation.set(-0.5, 0, 0);

// ---------- الإدخال ----------
function capture() {
  audio.unlock();
  if (touch.isTouch) { locked = true; showMenu(false); return; }
  $('game').requestPointerLock()?.catch?.(() => { $('msg').textContent = 'كليكي مرة أخرى باش تشد السوري'; });
}
function showMenu(open) {
  $('menu').hidden = !open;
  $('lobby').hidden = game.playing;
  $('paused').hidden = !game.playing;
  touch.show(game.playing && !open);
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === $('game');
  player.mouse.down = player.mouse.right = false;
  for (const k in player.keys) player.keys[k] = false;
  if (game.playing) showMenu(!locked);
});
addEventListener('mousemove', e => { if (locked && me.alive) player.look(e.movementX, e.movementY); });
addEventListener('mousedown', e => {
  if (!locked || touch.isTouch) return;
  if (e.button === 0) player.mouse.down = true;
  if (e.button === 2) player.mouse.right = true;
});
addEventListener('mouseup', e => {
  if (e.button === 0) player.mouse.down = false;
  if (e.button === 2) player.mouse.right = false;
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!locked) return;
  e.preventDefault();
  player.keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'KeyR') player.reload();
  if (e.code === 'KeyG') player.throwNade();
  if (e.code === 'Digit1') player.switchTo(me.primary);
  if (e.code === 'Digit2') player.switchTo('pistol');
  if (e.code === 'Tab') hud.board(game, true);
});
addEventListener('keyup', e => {
  player.keys[e.code] = false;
  if (e.code === 'Tab' && game.playing) hud.board(game, false);
});
touch.onMenu(() => { locked = false; showMenu(true); });
$('resume').onclick = capture;
$('game').onclick = () => { if (game.playing) capture(); };
$('leave').onclick = () => { net.send({ t: 'leave' }); quit(); };

// ---------- الشبكة ----------
function removeOther(id) {
  const r = game.others.get(id);
  if (r) scene.remove(r.root);
  game.others.delete(id);
}
function quit() {
  game.playing = false; me.alive = false;
  locked = false;
  for (const id of [...game.others.keys()]) removeOther(id);
  for (const m of nadeMeshes) scene.remove(m);
  nadeMeshes = [];
  $('hud').hidden = true;
  $('banner').textContent = '';
  if (document.pointerLockElement) document.exitPointerLock();
  menu.refresh();
  showMenu(true);
}

net.on('open', () => { $('msg').textContent = ''; });
net.on('close', () => { if (game.playing) quit(); $('msg').textContent = 'تقطعت الكونيكسيون، راهو يعاود…'; });
net.on('rooms', m => menu.showRooms(m.rooms));
net.on('error', m => { $('msg').textContent = m.text; });
net.on('joined', m => {
  game.id = m.id; game.mode = m.mode; game.playing = true;
  game.boxes = loadMap(m.map).boxes;
  $('hud').hidden = false;
  $('feed').replaceChildren();
  hud.board(game, false);
  showMenu(true);
  capture();
});
net.on('roster', m => {
  game.roster = new Map(m.players.map(p => [p.id, p]));
  const mine = game.roster.get(game.id);
  for (const p of m.players) {
    if (p.id === game.id) continue;
    const look = [p.skin, p.camo, p.primary, p.team, p.name].join('|');
    const old = game.others.get(p.id);
    if (old?.look === look) continue;
    const friend = game.mode === 'tdm' && p.team === mine?.team;
    const root = soldier(p, game.mode === 'tdm', friend);
    if (old) { root.position.copy(old.root.position); removeOther(p.id); }
    scene.add(root);
    game.others.set(p.id, { root, look, target: old?.target || new THREE.Vector3(), yaw: 0, pitch: 0, alive: false, revealUntil: 0, fresh: !old });
  }
});
net.on('left', m => removeOther(m.id));
net.on('spawn', m => {
  player.spawn(m);
  camera.position.set(m.pos.x, 1.62, m.pos.z);
  $('banner').textContent = '';
  hud.board(game, false);
});
let deadSnaps = 0;
net.on('snap', m => {
  game.left = m.left; game.score = m.score;
  if (me.alive) me.nades = m.g;
  for (const [id, x, y, z, yaw, pitch, crouch, hp, alive, weapon] of m.players) {
    if (id === game.id) {
      me.hp = hp;
      // احتياط: رسالة الرجوع ضاعت
      deadSnaps = alive && !me.alive ? deadSnaps + 1 : 0;
      if (deadSnaps > 20) { player.spawn({ pos: { x, y, z }, yaw, primary: me.primary }); $('banner').textContent = ''; deadSnaps = 0; }
      continue;
    }
    const r = game.others.get(id);
    if (!r) continue;
    r.target.set(x, y, z);
    // انقل فورًا عند الظهور الأول أو بعد إعادة الظهور
    if (r.fresh || (alive && !r.alive)) { r.root.position.copy(r.target); r.fresh = false; }
    r.yaw = yaw; r.pitch = pitch; r.alive = !!alive; r.weapon = weapon;
    r.root.visible = r.alive;
    r.root.userData.body.scale.y = crouch ? 0.67 : 1;
  }
  while (nadeMeshes.length < m.nades.length) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: '#2f4f2f' }));
    scene.add(s); nadeMeshes.push(s);
  }
  while (nadeMeshes.length > m.nades.length) scene.remove(nadeMeshes.pop());
  m.nades.forEach((p, i) => nadeMeshes[i].position.set(...p));
});
net.on('shot', m => {
  const mine = m.id === game.id;
  const start = mine ? new THREE.Vector3(0.18, -0.14, -0.9).applyMatrix4(camera.matrixWorld).toArray() : m.o;
  for (const end of m.ends) tracer(start, end);
  if (!mine) {
    audio.shot(m.w, camera.position.distanceTo(new THREE.Vector3(...m.o)));
    const r = game.others.get(m.id);
    if (r) r.revealUntil = performance.now() / 1000 + 1.5;
  }
});
net.on('boom', m => {
  explosion(m.p);
  audio.boom(camera.position.distanceTo(new THREE.Vector3(...m.p)));
});
net.on('hitmark', m => { hud.flash('hit', 1, 250, m.kill ? '#ff3b3b' : m.head ? '#ffd000' : '#fff'); audio.click(); });
net.on('hurt', () => hud.flash('hurt', 0.8, 500));
net.on('kill', m => {
  const a = game.roster.get(m.killer), v = game.roster.get(m.victim);
  const color = p => (game.mode === 'tdm' && p ? TEAM_COLORS[p.team] : '#fff');
  const how = m.weapon === 'grenade' ? 'قنبلة' : WEAPONS[m.weapon].name;
  hud.feed([[a?.name, color(a)], [`[${how}${m.head ? ' · رأس' : ''}]`, '#aaa'], [v?.name, color(v)]]);
  if (m.killer === game.id && m.victim !== game.id) {
    profile.kills++; profile.xp += m.head ? 125 : 100; save();
    fx.onKill(m.streak, m.head);
    if (m.streak >= 3) hud.feed([[`سلسلة ${m.streak} قتلات!`, '#f59e0b']]);
  }
  if (m.victim === game.id) {
    me.alive = false; profile.deaths++; save();
    $('banner').textContent = m.killer === game.id ? 'قتلت روحك' : `قتلك ${a?.name}`;
  }
});
net.on('over', m => {
  const mine = game.roster.get(game.id);
  const won = game.mode === 'tdm' ? m.winnerTeam === mine?.team : m.winnerId === game.id;
  if (won) { profile.xp += 300; save(); }
  const title = m.winnerTeam === -1 ? 'تعادل' : won ? 'ربحتو!' : 'خسرتو';
  $('banner').textContent = `${title}\nبارتية جديدة من بعد 10 ثواني`;
  me.alive = false;
  hud.board(game, true);
});

// ---------- الحلقة ----------
menu.init();
net.connect();
setInterval(() => { if (game.playing && me.alive) player.sendState(); }, 33);

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.playing) {
    player.update(dt, game.boxes, locked);
    const k = 1 - Math.pow(0.000001, dt); // استيفاء سلس بين لقطات الخادم
    for (const r of game.others.values()) {
      r.root.position.lerp(r.target, k);
      const diff = Math.atan2(Math.sin(r.yaw - r.root.rotation.y), Math.cos(r.yaw - r.root.rotation.y));
      r.root.rotation.y += diff * k;
      r.root.userData.gun.rotation.x = r.pitch;
    }
    hud.update(me, game);
  }
  stepEffects(dt);
  renderer.render(scene, camera);
  menu.spin(now / 1000);
});
