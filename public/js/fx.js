// إعلانات القتل، المهمة اليومية، ولون النيشان
import { profile, save } from './profile.js';

const make = (tag, css, text = '') => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };
const pop = make('div', 'position:fixed;top:22%;left:0;right:0;text-align:center;font:900 38px system-ui;pointer-events:none;z-index:8;opacity:0;transition:opacity .2s,transform .2s;text-shadow:0 0 12px #000');
document.body.append(pop);
let timer, ctx;

function beep(notes) {
  try {
    ctx ??= new AudioContext();
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.09;
      o.frequency.value = f; o.type = 'triangle';
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.15);
    });
  } catch {}
}
function announce(text, color, notes) {
  pop.textContent = text; pop.style.color = color; pop.style.opacity = 1; pop.style.transform = 'scale(1.15)';
  clearTimeout(timer);
  timer = setTimeout(() => { pop.style.opacity = 0; pop.style.transform = 'scale(1)'; }, 1400);
  beep(notes);
}

// المهمة اليومية: 10 قتلات = 500 XP وبطاقة تبديل السمية
const today = new Date().toDateString();
if (profile.day !== today) { profile.day = today; profile.daily = 0; }
const card = make('div', '');
card.className = 'card';
const bar = make('progress', 'width:100%;accent-color:#22d3ee'), info = make('p', 'margin:0 0 6px');
bar.max = 10;
card.append(make('h2', 'margin:0 0 6px', 'المهمة اليومية'), info, bar);
document.querySelector('.panel .help').before(card);
function show() {
  bar.value = profile.daily;
  info.textContent = profile.daily >= 10 ? 'كملتها! ارجع غدوة' : `اقتل 10 (${profile.daily}/10)`;
}
show();

export function onKill(streak, head) {
  const names = { 2: 'دوبل!', 3: 'تريبل!', 5: 'ما يتحبسش!', 7: 'أسطورة!' };
  if (names[streak]) announce(names[streak], '#f59e0b', [520, 660, 880]);
  else if (head) announce('في الراس!', '#ef4444', [900, 1300]);
  else announce('+100 XP', '#4ade80', [660, 880]);
  if (profile.daily < 10 && ++profile.daily === 10) {
    profile.xp += 500; profile.cards = (profile.cards ?? 3) + 1;
    announce('المهمة كملت! +500 XP', '#22d3ee', [520, 660, 880, 1040]);
  }
  save(); show();
}

const colors = { أبيض: '#ffffff', أخضر: '#4ade80', أحمر: '#ef4444', أصفر: '#facc15', سماوي: '#22d3ee' };
const label = make('label', ''), select = make('select', ''), style = make('style', '');
for (const name in colors) select.add(new Option(name, colors[name]));
try { select.value = localStorage.getItem('cross') || '#ffffff'; } catch {}
const paint = () => {
  const c = `linear-gradient(${select.value}, ${select.value})`;
  style.textContent = `#cross{background:${c} center/2px 100% no-repeat,${c} center/100% 2px no-repeat!important}`;
};
select.onchange = () => { paint(); try { localStorage.setItem('cross', select.value); } catch {} };
label.append('لون النيشان', select);
card.append(label);
document.head.append(style);
paint();
