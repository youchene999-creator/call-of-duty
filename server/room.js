// منطق غرفة واحدة: اللاعبون، الإصابات، القنابل، النتيجة، المؤقت، البوتات
import { WEAPONS, PRIMARIES, SKINS, CAMOS, LIMITS, PLAYER, RESPAWN, MAX_PLAYERS } from '../shared/config.js';
import { MAPS } from '../shared/maps.js';
import { bounds, rayBox, rayWorld, fits } from '../shared/physics.js';
import { thinkBot } from './bots.js';

const clean = (s, d) => (String(s ?? '').replace(/[<>&"']/g, '').trim().slice(0, 16) || d);
const pick = (obj, k, d) => (Object.hasOwn(obj, k) ? k : d);
const num = n => (Number.isFinite(n) ? n : 0);
const vec = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
const now = () => Date.now() / 1000;

export class Room {
  constructor(id, o) {
    this.id = id;
    this.name = clean(o.name, 'غرفة ' + id);
    this.mapId = pick(MAPS, o.map, 'warehouse');
    this.mode = o.mode === 'ffa' ? 'ffa' : 'tdm';
    this.minutes = Math.min(20, Math.max(1, num(o.minutes) || 8));
    this.max = MAX_PLAYERS;
    this.map = MAPS[this.mapId];
    this.boxes = this.map.boxes.map(bounds);
    this.players = new Map();
    this.nades = [];
    this.botId = 100000;
    this.botLevel = o.level;
    this.wantBots = Math.min(8, Math.max(0, Math.floor(num(o.bots))));
    this.reset();
    for (let i = 0; i < this.wantBots; i++) this.addBot(i);
    this.last = now();
    this.timer = setInterval(() => this.tick(), 50);
  }

  close() { clearInterval(this.timer); }
  humans() { return [...this.players.values()].filter(p => !p.bot).length; }
  summary() { return { id: this.id, name: this.name, map: this.mapId, mode: this.mode, players: this.humans(), max: this.max }; }

  send(p, m) { if (p.ws?.readyState === 1) p.ws.send(JSON.stringify(m)); }
  all(m) { for (const p of this.players.values()) this.send(p, m); }

  reset() {
    this.endsAt = now() + this.minutes * 60;
    this.over = false;
    this.teamScore = [0, 0];
    this.nades = [];
  }

  smallerTeam() {
    const n = [0, 0];
    for (const p of this.players.values()) n[p.team]++;
    return n[0] <= n[1] ? 0 : 1;
  }

  make(id, profile) {
    return {
      id, name: clean(profile.name, 'جندي ' + id),
      skin: pick(SKINS, profile.skin, 'desert'), camo: pick(CAMOS, profile.camo, 'black'),
      primary: PRIMARIES.includes(profile.primary) ? profile.primary : 'rifle',
      team: this.smallerTeam(), kills: 0, deaths: 0, streak: 0,
      pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, crouch: false, hp: 100, alive: false,
    };
  }

  add(ws, profile) {
    // أخرج بوتًا ليأخذ اللاعب مكانه عند امتلاء الغرفة
    if (this.players.size >= this.max) {
      const bot = [...this.players.values()].find(p => p.bot);
      if (bot) this.remove(bot.id);
    }
    const p = this.make(ws.pid, profile);
    p.ws = ws; ws.room = this;
    this.players.set(p.id, p);
    this.send(p, { t: 'joined', id: p.id, map: this.mapId, mode: this.mode, name: this.name });
    this.roster();
    this.spawn(p);
  }

  addBot(i) {
    const p = this.make(this.botId++, {
      name: 'BOT ' + ['صقر', 'ذئب', 'فهد', 'نمر', 'أسد', 'عقاب', 'ثعلب', 'دب'][i % 8],
      skin: ['desert', 'forest', 'urban', 'night'][i % 4], primary: ['rifle', 'smg'][i % 2],
    });
    p.bot = { think: 0, cooldown: 1 };
    this.players.set(p.id, p);
    this.spawn(p);
  }

  remove(id) {
    this.players.delete(id);
    this.all({ t: 'left', id });
    this.roster();
  }

  roster() {
    this.all({ t: 'roster', players: [...this.players.values()].map(p =>
      ({ id: p.id, name: p.name, skin: p.skin, camo: p.camo, team: p.team, primary: p.primary, kills: p.kills, deaths: p.deaths, bot: !!p.bot })) });
  }

  enemies(a, b) { return a.id !== b.id && (this.mode === 'ffa' || a.team !== b.team); }

  spawn(p) {
    const points = this.mode === 'ffa' ? this.map.spawns.flat() : this.map.spawns[p.team];
    const foes = [...this.players.values()].filter(q => q.alive && this.enemies(p, q));
    // اختر أبعد نقطة عن الأعداء مع قليل من العشوائية
    let best = points[0], score = -1;
    for (const [x, z] of points) {
      const s = Math.min(60, ...foes.map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) + Math.random() * 6;
      if (s > score && fits({ x, y: 0, z }, PLAYER.height, this.boxes)) { score = s; best = [x, z]; }
    }
    p.pos = { x: best[0], y: 0, z: best[1] };
    p.yaw = Math.atan2(best[0], best[1]);
    p.hp = 100; p.alive = true; p.weapon = p.primary;
    p.ammo = { [p.primary]: WEAPONS[p.primary].mag, pistol: WEAPONS.pistol.mag };
    p.nextShot = 0; p.reloadUntil = 0; p.nadeCount = 2; p.safeUntil = now() + 1.5; p.lastHit = 0;
    this.send(p, { t: 'spawn', pos: p.pos, yaw: p.yaw, primary: p.primary });
  }

  handle(id, m) {
    const p = this.players.get(id);
    if (!p) return;
    if (m.t === 'loadout') {
      p.skin = pick(SKINS, m.skin, p.skin); p.camo = pick(CAMOS, m.camo, p.camo);
      if (PRIMARIES.includes(m.primary)) p.primary = m.primary; // يطبَّق السلاح عند الظهور القادم
      return this.roster();
    }
    if (!p.alive || this.over) return;
    if (m.t === 'state' && vec(m.p)) {
      const [x, y, z] = m.p;
      // فحص معقولية بسيط يمنع القفزات البعيدة وحزم ما قبل إعادة الظهور
      if (Math.hypot(x - p.pos.x, z - p.pos.z) < 3) p.pos = { x, y: Math.max(0, Math.min(6, y)), z };
      p.yaw = num(m.yaw); p.pitch = num(m.pitch); p.crouch = !!m.c;
      if ((m.w === 'pistol' || m.w === p.primary) && m.w !== p.weapon) { p.weapon = m.w; p.reloading = null; } // التبديل يلغي التلقيم
    } else if (m.t === 'reload') this.reload(p);
    else if (m.t === 'fire' && vec(m.o) && Array.isArray(m.d)) this.fire(p, m.o, m.d.slice(0, 8).filter(vec));
    else if (m.t === 'nade' && vec(m.o) && vec(m.d)) this.throwNade(p, m.o, m.d);
  }

  reload(p) {
    const t = now(), w = p.weapon;
    if ((p.reloading === w && t < p.reloadUntil) || p.ammo[w] >= WEAPONS[w].mag) return;
    p.reloadUntil = t + WEAPONS[w].reload;
    p.reloading = w;
  }

  fire(p, o, dirs) {
    const t = now(), w = WEAPONS[p.weapon];
    if (p.reloading && t >= p.reloadUntil - 0.15) { p.ammo[p.reloading] = WEAPONS[p.reloading].mag; p.reloading = null; }
    // سماحية صغيرة لتذبذب الشبكة
    if (t < p.nextShot - 0.05 || (p.reloading === p.weapon) || p.ammo[p.weapon] <= 0) return;
    const eye = p.crouch ? 1.05 : 1.62;
    if (Math.hypot(o[0] - p.pos.x, o[1] - p.pos.y - eye, o[2] - p.pos.z) > 2) return;
    // لا يُسمح بأن يكون مصدر الطلقة خلف جدار
    const from = [p.pos.x, p.pos.y + eye, p.pos.z];
    const gap = Math.hypot(o[0] - from[0], o[1] - from[1], o[2] - from[2]);
    if (gap > 0.01 && rayWorld(from, o.map((v, i) => (v - from[i]) / gap), this.boxes) < gap) return;
    p.nextShot = Math.max(t, p.nextShot) + 60 / w.rpm;
    p.ammo[p.weapon]--;
    p.safeUntil = 0;
    const ends = [], hits = new Map();
    for (let d of dirs.slice(0, w.pellets)) {
      const len = Math.hypot(...d);
      if (!len) continue;
      d = d.map(v => v / len);
      let dist = rayWorld(o, d, this.boxes), victim = null, head = false;
      for (const q of this.players.values()) {
        if (!q.alive || !this.enemies(p, q)) continue;
        const h = q.crouch ? PLAYER.crouch : PLAYER.height;
        const { x, y, z } = q.pos;
        const body = rayBox(o, d, { min: [x - 0.38, y, z - 0.38], max: [x + 0.38, y + h - 0.35, z + 0.38] });
        const top = rayBox(o, d, { min: [x - 0.22, y + h - 0.35, z - 0.22], max: [x + 0.22, y + h + 0.05, z + 0.22] });
        const hit = Math.min(body, top);
        if (hit < dist) { dist = hit; victim = q; head = top <= body; }
      }
      ends.push(o.map((v, i) => +(v + d[i] * dist).toFixed(2)));
      if (victim) {
        const prev = hits.get(victim) || { dmg: 0, head: false };
        hits.set(victim, { dmg: prev.dmg + w.dmg * (head ? w.head : 1), head: prev.head || head });
      }
    }
    this.all({ t: 'shot', id: p.id, o, ends, w: p.weapon });
    for (const [q, h] of hits) this.damage(q, p, h.dmg, p.weapon, h.head);
  }

  damage(victim, attacker, amount, weapon, head = false) {
    if (!victim.alive || this.over || now() < victim.safeUntil) return;
    // ضرر البوتات ناقص حسب المستوى
    if (attacker.bot && !victim.bot) amount *= { easy: 0.3, medium: 0.45, hard: 0.7, expert: 1 }[this.botLevel] ?? 0.45;
    victim.hp -= amount;
    victim.lastHit = now();
    // مكافأة القتل: صحة، وقنبلة كل 3 قتلات
    if (victim.hp <= 0 && attacker !== victim && attacker.alive) {
      attacker.hp = Math.min(100, attacker.hp + 30);
      if (((attacker.streak || 0) + 1) % 3 === 0) attacker.nadeCount = Math.min(4, attacker.nadeCount + 1);
    }
    if (victim.bot) victim.bot.target = attacker.id;
    if (attacker !== victim) this.send(attacker, { t: 'hitmark', head, kill: victim.hp <= 0 });
    this.send(victim, { t: 'hurt', from: [attacker.pos.x, attacker.pos.z] });
    if (victim.hp > 0) return;
    victim.hp = 0; victim.alive = false; victim.deaths++; victim.streak = 0;
    if (attacker !== victim) {
      attacker.kills++; attacker.streak++;
      if (this.mode === 'tdm') this.teamScore[attacker.team]++;
    }
    this.all({ t: 'kill', killer: attacker.id, victim: victim.id, weapon, head, streak: attacker.streak });
    this.roster();
    victim.respawnAt = now() + RESPAWN;
    const limit = LIMITS[this.mode];
    if (this.mode === 'tdm' ? this.teamScore.some(s => s >= limit) : attacker.kills >= limit) this.end();
  }

  throwNade(p, o, d) {
    const len = Math.hypot(...d);
    if (p.nadeCount <= 0 || !len || Math.hypot(o[0] - p.pos.x, o[2] - p.pos.z) > 2) return;
    p.nadeCount--;
    this.nades.push({ owner: p.id, p: [p.pos.x, p.pos.y + 1.5, p.pos.z], v: d.map((c, i) => c / len * 14 + (i === 1 ? 3 : 0)), boom: now() + 2.2 });
  }

  stepNades(dt, t) {
    for (const n of this.nades) {
      n.v[1] -= PLAYER.gravity * dt;
      for (let i = 0; i < 3; i++) {
        const next = [...n.p];
        next[i] += n.v[i] * dt;
        const inside = next[1] < 0.1 || this.boxes.some(b => next.every((c, k) => c > b.min[k] && c < b.max[k]));
        if (inside) { n.v = n.v.map((c, k) => c * (k === i ? -0.4 : 0.85)); } else n.p = next;
      }
      if (t < n.boom) continue;
      const owner = this.players.get(n.owner);
      this.all({ t: 'boom', p: n.p });
      if (!owner) continue;
      for (const q of this.players.values()) {
        if (!q.alive || (q !== owner && !this.enemies(owner, q))) continue;
        const to = [q.pos.x - n.p[0], q.pos.y + 0.9 - n.p[1], q.pos.z - n.p[2]];
        const dist = Math.hypot(...to) || 0.01;
        if (dist > 6 || rayWorld(n.p, to.map(c => c / dist), this.boxes) < dist - 0.4) continue;
        this.damage(q, owner, 140 * (1 - dist / 7), 'grenade');
      }
    }
    this.nades = this.nades.filter(n => t < n.boom);
  }

  end() {
    this.over = true;
    const top = [...this.players.values()].sort((a, b) => b.kills - a.kills)[0];
    const [a, b] = this.teamScore;
    this.all({ t: 'over', winnerTeam: this.mode === 'tdm' ? (a === b ? -1 : a > b ? 0 : 1) : null, winnerId: top?.id });
    this.restartAt = now() + 10;
  }

  tick() {
    const t = now(), dt = Math.min(0.1, t - this.last);
    this.last = t;
    if (this.over) {
      if (t >= this.restartAt) {
        this.reset();
        for (const p of this.players.values()) { p.kills = p.deaths = p.streak = 0; }
        for (const p of this.players.values()) this.spawn(p);
        this.roster();
      }
      return;
    }
    for (const p of this.players.values()) {
      if (!p.alive) { if (t >= p.respawnAt) this.spawn(p); continue; }
      if (p.reloading && t >= p.reloadUntil) { p.ammo[p.reloading] = WEAPONS[p.reloading].mag; p.reloading = null; }
      if (p.hp < 100 && t - p.lastHit > 4) p.hp = Math.min(100, p.hp + 35 * dt); // استرجاع الصحة
      if (p.bot) thinkBot(this, p, dt, t);
    }
    this.stepNades(dt, t);
    if (t >= this.endsAt) this.end();
    const state = {
      t: 'snap', left: Math.max(0, this.endsAt - t), score: this.teamScore,
      players: [...this.players.values()].map(p => [p.id, +p.pos.x.toFixed(2), +p.pos.y.toFixed(2), +p.pos.z.toFixed(2),
        +p.yaw.toFixed(3), +p.pitch.toFixed(3), p.crouch ? 1 : 0, Math.ceil(p.hp), p.alive ? 1 : 0, p.weapon]),
      nades: this.nades.map(n => n.p.map(c => +c.toFixed(2))),
    };
    for (const p of this.players.values()) if (!p.bot) this.send(p, { ...state, ammo: p.ammo, g: p.nadeCount });
  }
}
