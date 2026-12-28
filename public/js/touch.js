// أزرار اللمس للهاتف
import * as player from './player.js';
import * as audio from './audio.js';

export const isTouch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const { keys, mouse, me } = player;

const css = document.createElement('style');
css.textContent = `
#touch{position:fixed;inset:0;z-index:5;touch-action:none;user-select:none;-webkit-user-select:none;direction:ltr}
#touch[hidden]{display:none}
#touch button{position:absolute;width:58px;height:58px;border-radius:50%;border:1px solid #fff8;background:#0007;color:#fff;font:14px sans-serif;padding:0;touch-action:none}
#touch .stick{position:absolute;left:24px;bottom:90px;width:120px;height:120px;border-radius:50%;border:2px solid #fff6;background:#0004;pointer-events:none}
#touch .knob{position:absolute;left:35px;top:35px;width:46px;height:46px;border-radius:50%;background:#fff8}`;
document.head.append(css);

const root = document.createElement('div');
root.id = 'touch';
root.hidden = true;
root.innerHTML = '<div class="stick"><div class="knob"></div></div>';
document.body.append(root);
const stick = root.firstChild, knob = stick.firstChild;

let move = null, aim = null;
function joystick(x, y) {
  const r = stick.getBoundingClientRect();
  let dx = x - r.left - 60, dy = y - r.top - 60;
  const d = Math.hypot(dx, dy), n = Math.max(1, d / 50);
  dx /= n; dy /= n;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  keys.KeyW = dy < -18; keys.KeyS = dy > 18; keys.KeyA = dx < -18; keys.KeyD = dx > 18;
  keys.ShiftLeft = d > 75 && keys.KeyW;
}
function stopMove() {
  move = null;
  knob.style.transform = '';
  keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = keys.ShiftLeft = false;
}

root.addEventListener('pointerdown', e => {
  e.preventDefault();
  audio.unlock();
  if (e.target !== root) return;
  root.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth / 2 && !move) { move = e.pointerId; joystick(e.clientX, e.clientY); }
  else if (!aim) aim = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
root.addEventListener('pointermove', e => {
  if (e.pointerId === move) joystick(e.clientX, e.clientY);
  if (aim && e.pointerId === aim.id) {
    if (me.alive) player.look((e.clientX - aim.x) * 2, (e.clientY - aim.y) * 2);
    aim.x = e.clientX; aim.y = e.clientY;
  }
});
for (const type of ['pointerup', 'pointercancel']) root.addEventListener(type, e => {
  if (e.pointerId === move) stopMove();
  if (aim && e.pointerId === aim.id) aim = null;
});

function button(label, right, bottom, down, up) {
  const b = document.createElement('button');
  b.textContent = label;
  b.style.right = right + 'px';
  b.style.bottom = bottom + 'px';
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); down(); });
  if (up) for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, up);
  root.append(b);
  return b;
}
const fire = button('تيري', 24, 100, () => { mouse.down = true; }, () => { mouse.down = false; });
fire.style.width = fire.style.height = '76px';
button('نيشي', 112, 130, () => { mouse.right = !mouse.right; });
button('نقز', 112, 60, () => { keys.Space = true; }, () => { keys.Space = false; });
button('اهبط', 180, 60, () => { keys.KeyC = !keys.KeyC; });
button('عمر', 24, 190, () => player.reload());
button('قنبلة', 92, 200, () => player.throwNade());
button('سلاح', 160, 200, () => player.switchTo(me.weapon === 'pistol' ? me.primary : 'pistol'));
const menuBtn = button('☰', 12, 0, () => root.dispatchEvent(new Event('openmenu')));
menuBtn.style.bottom = 'auto';
menuBtn.style.top = '70px';

export function show(on) {
  root.hidden = !on;
  if (!on) { stopMove(); aim = null; mouse.down = mouse.right = false; keys.Space = keys.KeyC = false; }
}
export const onMenu = fn => root.addEventListener('openmenu', fn);
