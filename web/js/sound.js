// 짧은 효과음. 소리 파일 없이 그 자리에서 만들어 낸다. 사용자가 누른 뒤에만 나고, 위쪽 단추로 끌 수 있다
const N = { // [시작(초), 높이(Hz), 길이(초), 모양, 크기]
  tap: [[0, 620, 0.035, 'square', 0.35]], pick: [[0, 520, 0.05, 'square', 0.45], [0.05, 780, 0.07, 'square', 0.45]],
  coin: [[0, 988, 0.06, 'square', 0.5], [0.06, 1319, 0.16, 'square', 0.5]],
  up: [[0, 523, 0.07, 'square', 0.5], [0.07, 659, 0.07, 'square', 0.5], [0.14, 784, 0.07, 'square', 0.5], [0.21, 1047, 0.18, 'square', 0.5]],
  level: [[0, 523, 0.09, 'square', 0.6], [0.09, 523, 0.05, 'square', 0.6], [0.16, 523, 0.05, 'square', 0.6], [0.23, 698, 0.13, 'square', 0.6], [0.37, 659, 0.09, 'square', 0.6], [0.47, 784, 0.09, 'square', 0.6], [0.57, 1047, 0.34, 'square', 0.6], [0.57, 523, 0.34, 'triangle', 0.9]],
  down: [[0, 392, 0.12, 'triangle', 0.9], [0.13, 330, 0.12, 'triangle', 0.9], [0.26, 247, 0.26, 'triangle', 0.9]],
  news: [[0, 740, 0.07, 'square', 0.5], [0.09, 740, 0.07, 'square', 0.5], [0.18, 988, 0.2, 'square', 0.5]],
  door: [[0, 880, 0.1, 'triangle', 0.8], [0.13, 659, 0.2, 'triangle', 0.8]], snap: [[0, 1800, 0.02, 'square', 0.4], [0.06, 1200, 0.03, 'square', 0.4]], pop: [[0, 330, 0.03, 'sine', 0.7], [0.03, 560, 0.05, 'sine', 0.7]],
};
export const SOUNDS = Object.keys(N);
let ctx, muted = false;
export const mute = on => { muted = !!on; };
export function sound(name) {
  if (muted || !N[name]) return; const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return;
  try {
    ctx ||= new A(); if (ctx.state === 'suspended') ctx.resume(); const t0 = ctx.currentTime + 0.005;
    for (const [at, hz, len, type, vol] of N[name]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(vol * 0.09, t0 + at); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len); o.connect(g).connect(ctx.destination); o.start(t0 + at); o.stop(t0 + at + len + 0.02); }
  } catch { /* 소리가 안 나도 게임은 그대로 */ }
}
