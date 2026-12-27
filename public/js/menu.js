// القائمة: الملف الشخصي، الأزياء، المعاينة، الغرف
import * as THREE from 'three';
import { WEAPONS, PRIMARIES, SKINS, CAMOS, MODES } from '/shared/config.js';
import { MAPS } from '/shared/maps.js';
import { profile, save, level } from './profile.js';
import { soldier } from './models.js';
import { send } from './net.js';
import { $, el } from './hud.js';

const options = (id, obj, label) => {
  $(id).replaceChildren(...Object.entries(obj).map(([k, v]) => {
    const o = el('option', label(v));
    o.value = k;
    const locked = v?.level > level();
    if (locked) { o.disabled = true; o.textContent += ` (مستوى ${v.level})`; }
    return o;
  }));
};

export function refresh() {
  options('primary', Object.fromEntries(PRIMARIES.map(k => [k, WEAPONS[k]])), w => w.name);
  options('skin', SKINS, s => s.name);
  options('camo', CAMOS, s => s.name);
  for (const id of ['name', 'primary', 'skin', 'camo', 'sens']) $(id).value = profile[id];
  $('stats').textContent = `المستوى ${level()} · XP ${profile.xp} · قتل ${profile.kills} · موت ${profile.deaths}`;
  preview();
}

let renderer, model;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 2.1, 0.1, 20);
scene.add(new THREE.HemisphereLight('#fff', '#334', 2.5));
cam.position.set(0, 1.25, 4.2);
cam.lookAt(0, 1, 0);

function preview() {
  renderer ||= new THREE.WebGLRenderer({ canvas: $('preview'), antialias: true, alpha: true });
  if (model) scene.remove(model);
  model = soldier({ ...profile, team: 0 }, false, false);
  scene.add(model);
}
export function spin(t) {
  if (!model || $('menu').hidden) return;
  model.rotation.y = t * 0.8;
  renderer.render(scene, cam);
}

export const loadout = () => ({ name: profile.name, primary: profile.primary, skin: profile.skin, camo: profile.camo });

export function init() {
  for (const id of ['name', 'primary', 'skin', 'camo', 'sens']) {
    $(id).onchange = () => {
      profile[id] = id === 'sens' ? Number($(id).value) : $(id).value;
      save(); preview();
      send({ t: 'loadout', ...loadout() });
    };
  }
  options('map', MAPS, m => m.name);
  options('mode', MODES, m => m);
  $('host').onclick = () => send({
    t: 'host', profile: loadout(),
    options: { name: profile.name, map: $('map').value, mode: $('mode').value, minutes: +$('minutes').value, bots: +$('bots').value, level: botLevel.value },
  });
  fetch('/info').then(r => r.json()).then(i => {
    if (location.protocol === 'https:') $('addr').textContent = 'صحابك يدخلو من: ' + location.origin;
    else if (i.addresses.length) $('addr').textContent = 'صحابك يدخلو من: ' + i.addresses.join('  |  ');
  });
  refresh();
}

export function showRooms(rooms) {
  if (!rooms.length) return $('rooms').replaceChildren(el('p', 'مازال ما كاين حتى غرفة.'));
  $('rooms').replaceChildren(...rooms.map(r => {
    const row = el('div'), join = el('button', 'ادخل');
    row.className = 'room';
    join.onclick = () => send({ t: 'join', room: r.id, profile: loadout() });
    row.append(el('span', `${r.name} · ${MAPS[r.map].name} · ${MODES[r.mode]} · ${r.players}/${r.max}`), join);
    return row;
  }));
}

// قائمة صعوبة البوتات
const botLevel = document.createElement('select');
for (const [value, text] of [['easy', 'ساهل'], ['medium', 'عادي'], ['hard', 'واعر'], ['expert', 'واعر بزاف']]) botLevel.add(new Option(text, value, false, value === 'medium'));
const botLabel = document.createElement('label');
botLabel.append('قوة البوتات ', botLevel);
document.getElementById('bots').closest('label').after(botLabel);
