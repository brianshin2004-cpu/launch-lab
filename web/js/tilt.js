// 휴대폰을 기울이면 재고도 기운다. 센서가 준 두 각도로 화면 위의 중력 방향만 정하고, 값은 저장하거나 보내지 않는다
const subs = new Set(); let g = { x: 0, y: 1 }, on = false; export let felt = false; // felt: 정말 기울기 값이 들어왔나
// beta: 앞뒤로 세운 각도, gamma: 좌우로 기울인 각도. 눕혀 놓아도 아래로 조금은 당긴다. 가로로 돌린 화면에서는 쓰지 않는다
export function pull(beta, gamma, turn = 0) {
  if (turn || !Number.isFinite(beta) || !Number.isFinite(gamma)) return { x: 0, y: 1 };
  const r = Math.PI / 180, x = Math.cos(beta * r) * Math.sin(gamma * r) * 1.6; return { x: Math.max(-1, Math.min(1, Math.abs(x) < 0.06 ? 0 : x)), y: Math.max(0.35, Math.sin(beta * r)) };
}
const hear = e => { if (e.beta == null && e.gamma == null) return; felt = true; const n = pull(e.beta, e.gamma, globalThis.screen?.orientation?.angle || 0); if (Math.hypot(n.x - g.x, n.y - g.y) < 0.05) return; g = n; for (const f of subs) f(g); };
const start = again => { if (on && !again) return; if (on) removeEventListener('deviceorientation', hear); on = true; addEventListener('deviceorientation', hear); };
const E = () => globalThis.DeviceOrientationEvent, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const locked = () => !felt && !still() && matchMedia('(pointer:coarse)').matches && typeof E()?.requestPermission === 'function'; // 아이폰은 물어보고 허락을 받아야 값이 들어온다. 안드로이드는 이미 들어오고 있어 묻지 않는다
export async function ask() { try { if (await E().requestPermission() === 'granted') { start(true); return true; } } catch { /* 거절하거나 막아 둔 기기 */ } return false; }
export function lean(f) { if (still()) return () => {}; if (E() && matchMedia('(pointer:coarse)').matches) start(); subs.add(f); f(g); return () => subs.delete(f); }
