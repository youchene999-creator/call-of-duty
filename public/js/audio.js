// أصوات مولَّدة برمجيًا، دون ملفات
let ctx, noise;

export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}

function burst(freq, dur, vol) {
  if (!ctx || vol < 0.005) return;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = noise;
  filter.type = 'lowpass'; filter.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(0, Math.random() * 0.5, dur);
}

const falloff = dist => 1 / (1 + dist / 6);
export const shot = (w, dist = 0) => burst(w === 'sniper' || w === 'shotgun' ? 900 : w === 'pistol' ? 2200 : 1600, w === 'sniper' ? 0.45 : 0.13, 0.35 * falloff(dist));
export const boom = dist => burst(300, 0.8, 0.9 * falloff(dist));
export const click = () => burst(5000, 0.04, 0.2);
