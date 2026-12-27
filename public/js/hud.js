// الواجهة أثناء اللعب: الصحة، الذخيرة، الرادار، سجل القتل، لوحة النتائج
import { WEAPONS, TEAM_COLORS, LIMITS } from '/shared/config.js';

export const $ = id => document.getElementById(id);

export function el(tag, text, style) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

export function flash(id, strength = 1, ms = 300, color) {
  const e = $(id);
  if (color) e.style.color = color;
  e.animate([{ opacity: strength }, { opacity: 0 }], ms);
}

export function feed(parts) {
  const row = el('div');
  for (const [text, color] of parts) row.append(el('span', text + ' ', color ? `color:${color}` : ''));
  $('feed').append(row);
  setTimeout(() => row.remove(), 5000);
}

export function update(me, game) {
  const t = performance.now() / 1000;
  $('hp').textContent = Math.ceil(me.hp);
  $('hpbar').style.width = me.hp + '%';
  $('hpbar').style.background = me.hp > 40 ? '#22c55e' : '#ef4444';
  $('ammo').textContent = `${WEAPONS[me.weapon].name}  ${t < me.reloadUntil ? '⟳' : me.ammo[me.weapon] ?? 0} / ${WEAPONS[me.weapon].mag}   ◉ ${me.nades}`;
  $('scope').style.display = me.alive && me.ads && me.weapon === 'sniper' ? 'block' : 'none';
  $('cross').style.visibility = me.ads || !me.alive ? 'hidden' : 'visible';
  const left = Math.ceil(game.left);
  $('clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (game.mode === 'tdm') $('score').textContent = `أزرق ${game.score[0]} — ${game.score[1]} أحمر (الهدف ${LIMITS.tdm})`;
  else {
    const list = [...game.roster.values()];
    const top = list.sort((a, b) => b.kills - a.kills)[0];
    $('score').textContent = `أنت ${game.roster.get(game.id)?.kills ?? 0} · المتصدر ${top?.kills ?? 0}/${LIMITS.ffa}`;
  }
  radar(me, game, t);
}

function radar(me, game, t) {
  const g = $('radar').getContext('2d');
  g.clearRect(0, 0, 160, 160);
  g.save();
  g.translate(80, 80);
  g.rotate(me.yaw);
  const mine = game.roster.get(game.id);
  for (const [id, r] of game.others) {
    if (!r.alive) continue;
    const info = game.roster.get(id);
    const friend = game.mode === 'tdm' && info?.team === mine?.team;
    if (!friend && t > r.revealUntil) continue; // العدو يظهر فقط عند إطلاقه النار
    g.fillStyle = friend ? TEAM_COLORS[mine.team] : '#ff3b3b';
    g.beginPath();
    g.arc((r.root.position.x - me.pos.x) * 3, (r.root.position.z - me.pos.z) * 3, 4, 0, 7);
    g.fill();
  }
  g.restore();
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(80, 73); g.lineTo(85, 86); g.lineTo(75, 86); g.fill();
}

export function board(game, show) {
  const b = $('board');
  b.hidden = !show;
  if (!show) return;
  const table = el('table'), head = el('tr');
  for (const h of ['اللاعب', 'قتل', 'موت', 'K/D']) head.append(el('th', h));
  table.append(head);
  const list = [...game.roster.values()].sort((a, c) => (game.mode === 'tdm' ? a.team - c.team : 0) || c.kills - a.kills);
  for (const p of list) {
    const row = el('tr', undefined, p.id === game.id ? 'background:#ffffff22' : '');
    const color = game.mode === 'tdm' ? TEAM_COLORS[p.team] : '#fff';
    row.append(el('td', p.name, `color:${color}`), el('td', p.kills), el('td', p.deaths), el('td', (p.kills / Math.max(1, p.deaths)).toFixed(2)));
    table.append(row);
  }
  b.replaceChildren(table);
}
