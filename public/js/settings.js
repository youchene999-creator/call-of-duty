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
  ['بندقية هجومية','Fusil d’assaut','Assault rifle'],['رشاش خفيف','Mitraillette','SMG'],['قنّاصة','Sniper','Sniper'],['بندقية خرطوش','Fusil à pompe','Shotgun'],['مسدس','Pistolet','Pistol'],
  ['الصحراء','Désert','Desert'],['الغابة','Forêt','Forest'],['المدينة','Ville','Urban'],['الليل','Nuit','Night'],['النخبة','Élite','Elite'],['الثلج','Neige','Snow'],['الكوموندو','Commando','Commando'],['البحرية','Marine','Navy'],['السايبر','Cyber','Cyber'],
  ['أسود','Noir','Black'],['تمويه غابي','Camouflage forêt','Woodland'],['النمر','Tigre','Tiger'],['الجليد','Glace','Ice'],['ذهبي','Or','Gold'],
  ['قتال الفرق','Match par équipes','Team deathmatch'],['الكل ضد الكل','Chacun pour soi','Free for all'],['المستودع','Entrepôt','Warehouse'],['دشرة الصحرا','Village du désert','Desert village'],['المدينة بالليل','Ville de nuit','Night city'],['ساحة التدريب','Terrain d’entraînement','Training ground'],
  ['نداء الميدان','Appel du terrain','Call of the Field'],['المستوى','Niveau','Level'],['مستوى','Niveau','Level'],['قتلات','éliminations','kills'],['قتل','Tués','Kills'],['موت','Morts','Deaths'],['النسبة','Ratio','Ratio'],
  ['بدل السمية','Changer de nom','Change name'],['عندك','il reste','you have'],['بطاقة','carte(s)','card(s)'],['ما بقاتلكش بطاقات','Plus de cartes','No cards left'],['أكد السمية الجديدة','Confirmer le nom','Confirm new name'],['حوّس على لاعب بالسمية','Chercher un joueur','Search for a player'],
  ['صحابك يدخلو من:','Vos amis entrent via :','Friends join at:'],['راهو يتكونيكتا…','Connexion…','Connecting…'],['النسخة العادية','Version normale','Normal version'],['النسخة الخفيفة (بلا لاڨ)','Version légère','Lite version'],
  ['تمشي','marcher','move'],['تجري','courir','sprint'],['تهبط','s’accroupir','crouch'],['تنقز','sauter','jump'],['الزر اليمين تنيشي','clic droit : viser','right click: aim'],['تعمر','recharger','reload'],['تبدل السلاح','changer d’arme','swap weapon'],['النتيجة','scores','scores'],['القائمة','menu','menu'],
  ['كليكي مرة أخرى باش تشد السوري','Cliquez encore pour capturer la souris','Click again to capture the mouse'],['تقطعت الكونيكسيون، راهو يعاود…','Connexion perdue, nouvelle tentative…','Disconnected, retrying…'],['هاد الغرفة ما راهيش متوفرة','Salle indisponible','Room unavailable'],
  ['قتلت روحك','Vous vous êtes éliminé','You killed yourself'],['قتلك','Tué par','Killed by'],['رأس','tête','headshot'],['سلسلة','Série de','Streak of'],['تعادل','Égalité','Draw'],['ربحتو!','Victoire !','Victory!'],['خسرتو','Défaite','Defeat'],['بارتية جديدة من بعد 10 ثواني','Nouvelle partie dans 10 s','New match in 10 s'],
  ['أزرق','Bleu','Blue'],['أحمر','Rouge','Red'],['الهدف','objectif','goal'],['المتصدر','Meneur','Leader'],['أنت','Vous','You'],['اللاعب','Joueur','Player'],['قنبلة','Grenade','Grenade'],
  ['تيري','Tirer','Fire'],['نيشي','Viser','Aim'],['نقز','Saut','Jump'],['اهبط','Bas','Duck'],['عمر','Recharger','Reload'],['سلاح','Arme','Gun'],['جندي','Soldat','Soldier'],
  ['صقر','Faucon','Falcon'],['ذئب','Loup','Wolf'],['فهد','Guépard','Cheetah'],['نمر','Tigre','Tiger'],['أسد','Lion','Lion'],['عقاب','Aigle','Eagle'],['ثعلب','Renard','Fox'],['دب','Ours','Bear'],['بوت','Bot','Bot'],['غرفة','Salle','Room'],
  ['الذهبي','Doré','Golden'],['النينجا','Ninja','Ninja'],['الشرطة','Police','Police'],['الخضرا','Les Verts','The Greens'],['البركان','Volcan','Volcano'],['الوردي','Rose','Pink'],['الشبح','Fantôme','Ghost'],['الملكي','Royal','Royal'],
  ['أحمر ناري','Rouge feu','Fire red'],['البحر','Océan','Ocean'],['السام','Toxique','Toxic'],['الغروب','Coucher de soleil','Sunset'],['المجرة','Galaxie','Galaxy'],['أبيض','Blanc','White'],['القلعة','Forteresse','Fortress'],
  ['المهمة اليومية','Mission du jour','Daily mission'],['كملتها! ارجع غدوة','Terminée ! Revenez demain','Done! Come back tomorrow'],['اقتل','Éliminez','Kill'],['لون النيشان','Couleur du viseur','Crosshair color'],['أخضر','Vert','Green'],['أصفر','Jaune','Yellow'],['سماوي','Cyan','Cyan'],
  ['دوبل!','Doublé !','Double!'],['تريبل!','Triplé !','Triple!'],['ما يتحبسش!','Inarrêtable !','Unstoppable!'],['أسطورة!','Légende !','Legendary!'],['في الراس!','En pleine tête !','Headshot!'],['المهمة كملت!','Mission accomplie !','Mission complete!'],
];
const langs = [['0', 'الدارجة'], ['1', 'Français'], ['2', 'English']];
let lang = +read('lang', '0');
const index = new Map(words.map(w => [w[0], w]));
// الأطول أولاً باش ما تتقطعش الجمل
const pattern = new RegExp([...index.keys()].sort((x, y) => y.length - x.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|').replace(/^/, '(?<![\\u0621-\\u0652])(?:') + ')(?![\\u0621-\\u0652])', 'g');
function fix(n) {
  if (n.nodeValue !== n.out) n.src = n.nodeValue;
  const out = lang ? n.src.replace(pattern, k => index.get(k)[lang]) : n.src;
  n.out = out;
  if (n.nodeValue !== out) n.nodeValue = out;
}
function translate(root = document.body) {
  if (root.nodeType === 3) return fix(root);
  if (root.nodeType !== 1 || root.tagName === 'SCRIPT') return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) fix(n);
  for (const i of root.querySelectorAll('input[placeholder]')) {
    i.src ??= i.placeholder;
    i.placeholder = lang ? i.src.replace(pattern, k => index.get(k)[lang]) : i.src;
  }
}
select('اللغة', langs, String(lang), v => { lang = +v; write('lang', v); translate(); });

card.append(make('a', { href: LITE ? '/' : '/?lite', textContent: LITE ? 'النسخة العادية' : 'النسخة الخفيفة (بلا لاڨ)', style: 'display:block;margin-top:10px;color:#67e8f9' }));
document.querySelector('.panel .help').before(card);
if (LITE) {
  document.head.append(make('style', { textContent: '#menu{background:#0b0e13!important}.card,.panel>.grid,#lobby,#paused{box-shadow:none}h1{text-shadow:none}#preview,#hud,#top{text-shadow:none}#preview{display:none}#game{image-rendering:pixelated}#hurt{box-shadow:none!important;border:6px solid #c00}#hud,#hud *,#top{text-shadow:none!important}#touch button,#radar,#feed div{background:#111!important}' }));
  document.getElementById('bots').value = 1;
}
new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'characterData') fix(m.target);
    else m.addedNodes.forEach(translate);
  }
}).observe(document.body, { childList: true, characterData: true, subtree: true });
translate();
