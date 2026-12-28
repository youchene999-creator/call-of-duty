// إعدادات مشتركة بين الخادم والمتصفح
export const WEAPONS = {
  rifle:  { name: 'بندقية هجومية', dmg: 26, head: 1.6, rpm: 600, mag: 30, reload: 2.0, spread: 0.035, ads: 0.006, recoil: 0.014, adsFov: 55, pellets: 1, auto: true },
  smg:    { name: 'رشاش خفيف',     dmg: 20, head: 1.5, rpm: 850, mag: 35, reload: 1.6, spread: 0.045, ads: 0.016, recoil: 0.010, adsFov: 62, pellets: 1, auto: true },
  sniper: { name: 'قنّاصة',        dmg: 90, head: 2.0, rpm: 45,  mag: 5,  reload: 2.8, spread: 0.09,  ads: 0.000, recoil: 0.07,  adsFov: 20, pellets: 1, auto: false },
  shotgun:{ name: 'بندقية خرطوش',  dmg: 15, head: 1.3, rpm: 75,  mag: 7,  reload: 2.4, spread: 0.09,  ads: 0.06,  recoil: 0.05,  adsFov: 65, pellets: 8, auto: false },
  pistol: { name: 'مسدس',          dmg: 28, head: 1.6, rpm: 320, mag: 12, reload: 1.3, spread: 0.03,  ads: 0.010, recoil: 0.018, adsFov: 62, pellets: 1, auto: false },
};
export const PRIMARIES = ['rifle', 'smg', 'sniper', 'shotgun'];

export const SKINS = {
  desert: { name: 'الصحراء', body: '#b89b6a', legs: '#8a734c', level: 1 },
  forest: { name: 'الغابة',  body: '#4d6b3a', legs: '#34482a', level: 1 },
  urban:  { name: 'المدينة', body: '#6b7280', legs: '#3f4550', level: 2 },
  night:  { name: 'الليل',   body: '#1f2937', legs: '#111827', level: 4 },
  gold:   { name: 'النخبة',  body: '#d4a017', legs: '#1c1c1c', level: 8 },
};
Object.assign(SKINS, {
  snow:  { name: 'الثلج',   body: '#e5e7eb', legs: '#9ca3af', level: 1 },
  red:   { name: 'الكوموندو', body: '#9f1239', legs: '#27272a', level: 1 },
  navy:  { name: 'البحرية',  body: '#1e3a8a', legs: '#172554', level: 1 },
  cyber: { name: 'السايبر',  body: '#06b6d4', legs: '#581c87', level: 3 },
});
export const CAMOS = {
  black:  { name: 'أسود',     colors: ['#222222', '#2e2e2e'], level: 1 },
  woods:  { name: 'تمويه غابي', colors: ['#3b5229', '#6b5a32', '#20301a'], level: 1 },
  tiger:  { name: 'النمر',     colors: ['#e07b18', '#161616'], level: 3 },
  ice:    { name: 'الجليد',    colors: ['#d9f2ff', '#5aa9d6', '#ffffff'], level: 5 },
  gold:   { name: 'ذهبي',      colors: ['#ffd24a', '#c99700', '#fff0a8'], level: 10 },
};

export const MODES = { tdm: 'قتال الفرق', ffa: 'الكل ضد الكل' };
export const LIMITS = { tdm: 50, ffa: 25 };
export const TEAM_COLORS = ['#3b82f6', '#ef4444'];
export const PLAYER = { radius: 0.35, height: 1.8, crouch: 1.2, walk: 5, sprint: 8, crouchSpeed: 2.6, jump: 7, gravity: 20 };
export const RESPAWN = 3, MAX_PLAYERS = 12;
export const levelOf = xp => 1 + Math.floor(Math.sqrt((xp || 0) / 100));

// لبسات وألوان جديدة
Object.assign(SKINS, {
  gold: { name: 'الذهبي', body: '#d4a017', legs: '#7c5e10', level: 5 },
  ninja: { name: 'النينجا', body: '#111827', legs: '#030712', level: 1 },
  police: { name: 'الشرطة', body: '#1d4ed8', legs: '#0f172a', level: 1 },
  alger: { name: 'الخضرا', body: '#ffffff', legs: '#15803d', level: 1 },
  lava: { name: 'البركان', body: '#ea580c', legs: '#1c1917', level: 2 },
  pink: { name: 'الوردي', body: '#ec4899', legs: '#500724', level: 1 },
  ghost: { name: 'الشبح', body: '#94a3b8', legs: '#334155', level: 3 },
  royal: { name: 'الملكي', body: '#7c3aed', legs: '#2e1065', level: 4 },
});
Object.assign(CAMOS, {
  red: { name: 'أحمر ناري', colors: ['#7f1d1d', '#ef4444', '#111111'], level: 1 },
  ocean: { name: 'البحر', colors: ['#0c4a6e', '#0ea5e9', '#e0f2fe'], level: 1 },
  toxic: { name: 'السام', colors: ['#14532d', '#84cc16', '#111111'], level: 2 },
  sunset: { name: 'الغروب', colors: ['#7c2d12', '#f97316', '#facc15'], level: 2 },
  galaxy: { name: 'المجرة', colors: ['#1e1b4b', '#a855f7', '#38bdf8'], level: 3 },
  white: { name: 'أبيض', colors: ['#e5e7eb', '#9ca3af', '#ffffff'], level: 1 },
});
