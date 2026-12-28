// الإعدادات: اللغة، دقة الشاشة، عداد FPS، النسخة الخفيفة
const LITE = new URLSearchParams(location.search).has('lite');
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const card = make('div', { className: 'card' });
card.append(make('h2', { textContent: 'الإعدادات' }));
function select(title, options, value, change) {
  const label = make('label'), s = make('select');
  for (const [v, t] of options) s.add(new Option(t, v, false, v === value));
  s.onchange = () => change(s.value);
  label.append(make('span', { textContent: title }), s);
  card.append(label);
}

const heights = [['0', 'حسب الجودة'], ['1080', '1920×1080'], ['900', '1600×900'], ['768', '1366×768'], ['720', '1280×720'], ['576', '1024×576'], ['480', '854×480'], ['382', '680×382'], ['270', '480×270'], ['180', '320×180']];
const key = LITE ? 'height-lite' : 'height';
select('دقة الشاشة', heights, read(key, LITE ? '382' : '0'), v => { write(key, v); dispatchEvent(new Event('resize')); });

const fps = make('div');
fps.style.cssText = 'position:fixed;bottom:4px;left:50%;transform:translateX(-50%);z-index:20;font:bold 13px monospace;color:#4ade80;background:#000a;padding:2px 8px;border-radius:4px;pointer-events:none;direction:ltr';
fps.hidden = read('fps', '1') !== '1';
document.body.append(fps);
select('عداد FPS', [['1', 'ON'], ['0', 'OFF']], read('fps', '1'), v => { write('fps', v); fps.hidden = v !== '1'; });
let frames = 0, since = performance.now();
requestAnimationFrame(function count(now) {
  frames++;
  if (now - since >= 500) { fps.textContent = Math.round(frames * 1000 / (now - since)) + ' FPS'; frames = 0; since = now; }
  requestAnimationFrame(count);
});

// اللغات: [الدارجة، الفرنسية، الإنجليزية]
const words = [
  ['الإعدادات', 'Paramètres', 'Settings'], ['اللغة', 'Langue', 'Language'], ['دقة الشاشة', 'Résolution', 'Resolution'], ['حسب الجودة', 'Automatique', 'Auto'], ['عداد FPS', 'Compteur FPS', 'FPS counter'],
  ['السلاح تاعك', 'Arme', 'Weapon'], ['لبسة الجندي', 'Tenue', 'Outfit'], ['لون السلاح', 'Camouflage', 'Weapon camo'], ['خفة السوري', 'Sensibilité souris', 'Mouse sensitivity'], ['جودة الرسوم', 'Qualité graphique', 'Graphics quality'], ['الاسم', 'Nom', 'Name'],
  ['اصنع غرفة', 'Créer une salle', 'Create a room'], ['الخريطة', 'Carte', 'Map'], ['النمط', 'Mode', 'Mode'], ['شحال من دقيقة', 'Durée (min)', 'Minutes'], ['شحال من بوت', 'Nombre de bots', 'Bots'], ['قوة البوتات', 'Niveau des bots', 'Bot difficulty'],
  ['ساهل', 'Facile', 'Easy'], ['عادي', 'Normal', 'Normal'], ['واعر', 'Difficile', 'Hard'], ['واعر بزاف', 'Expert', 'Expert'],
  ['صاوب غرفة وابدا', 'Créer et jouer', 'Host and play'], ['الغرف اللي كاينين', 'Salles disponibles', 'Open rooms'], ['مازال ما كاين حتى غرفة.', 'Aucune salle.', 'No rooms yet.'], ['ادخل', 'Rejoindre', 'Join'],
  ['البروفيل تاعي', 'Mon profil', 'My profile'], ['اللاعبين أونلاين', 'Joueurs en ligne', 'Players online'], ['ما كاين حتى لاعب في الغرف.', 'Aucun joueur.', 'No players.'], ['الحقو', 'Suivre', 'Join'],
  ['كمل اللعب', 'Reprendre', 'Resume'], ['اخرج من الغرفة', 'Quitter la salle', 'Leave room'],
];
const langs = [['0', 'الدارجة'], ['1', 'Français'], ['2', 'English']];
let lang = +read('lang', '0');
const index = new Map(words.flatMap(w => w.map(t => [t, w])));
function translate() {
  const walk = document.createTreeWalker(document.getElementById('menu'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const text = n.nodeValue.trim(), w = index.get(text);
    if (w && w[lang] !== text) n.nodeValue = n.nodeValue.replace(text, w[lang]);
  }
}
select('اللغة', langs, String(lang), v => { lang = +v; write('lang', v); translate(); });

card.append(make('a', { href: LITE ? '/' : '/?lite', textContent: LITE ? 'النسخة العادية' : 'النسخة الخفيفة (بلا لاڨ)', style: 'display:block;margin-top:10px;color:#67e8f9' }));
document.querySelector('.panel .help').before(card);
if (LITE) {
  document.head.append(make('style', { textContent: '#menu{background:#0b0e13!important}.card,.panel>.grid,#lobby,#paused{box-shadow:none}h1{text-shadow:none}#preview,#hud,#top{text-shadow:none}#preview{display:none}#game{image-rendering:pixelated}#hurt{box-shadow:none!important;border:6px solid #c00}#hud,#hud *,#top{text-shadow:none!important}#touch button,#radar,#feed div{background:#111!important}' }));
  document.getElementById('bots').value = 1;
}
new MutationObserver(translate).observe(document.getElementById('menu'), { childList: true, subtree: true });
translate();
