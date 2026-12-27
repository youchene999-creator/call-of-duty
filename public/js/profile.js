// الملف الشخصي المحلي (localStorage)
import { levelOf } from '/shared/config.js';

const KEY = 'fps-lan-profile';
const base = { name: 'جندي' + Math.floor(Math.random() * 900 + 100), xp: 0, kills: 0, deaths: 0, primary: 'rifle', skin: 'desert', camo: 'black', sens: 1 };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}

export const profile = { ...base, ...saved };
export const level = () => levelOf(profile.xp);
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch {}
}
save();
