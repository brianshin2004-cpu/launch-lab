// QR 그림. 외부 라이브러리 없이 주소 하나를 점으로 바꾼다 (바이트 방식, 오류 고침 M, 1~6판, 106자까지)
const PLAN = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [32, 18, 2], [43, 24, 2], [27, 16, 4]]; // 판마다 [묶음 하나의 글자, 고침 글자, 묶음 수]
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function fixers(data, n) { // 리드-솔로몬: 몇 점이 가려져도 읽히게 하는 덧글자
  let g = [1]; for (let i = 0; i < n; i++) { const q = [...g, 0]; g.forEach((c, k) => { q[k + 1] ^= mul(c, EXP[i]); }); g = q; }
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, k) => { r[i + k] ^= mul(c, f); }); } return r.slice(data.length);
}
const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
const ugly = m => { // 읽기 어려운 무늬일수록 크다
  const N = m.length, lines = [...m, ...m.map((_, i) => m.map(r => r[i]))]; let s = 0, on = 0;
  for (const L of lines) { let run = 1; for (let i = 1; i <= N; i++) { if (L[i] === L[i - 1]) run++; else { if (run > 4) s += run - 2; run = 1; } } const t = L.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { on += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; }
  return s + Math.floor(Math.abs(on / N / N * 20 - 10)) * 10;
};
export function qr(text) { // 1은 검은 점. 너무 길면 null
  const B = [...unescape(encodeURIComponent(text))].map(c => c.charCodeAt(0)), v = PLAN.findIndex(([d, , k]) => B.length + 2 <= d * k); if (v < 0) return null;
  const [size, ec, k] = PLAN[v], all = size * k, bits = [0, 1, 0, 0], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); }; put(B.length, 8); B.forEach(b => put(b, 8));
  for (let i = 0; i < 4 && bits.length < all * 8; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; D.length < all; i++) D.push(i % 2 ? 17 : 236);
  const parts = Array.from({ length: k }, (_, i) => D.slice(i * size, (i + 1) * size)), E = parts.map(p => fixers(p, ec)), flow = [];
  for (const [L, n] of [[parts, size], [E, ec]]) for (let i = 0; i < n; i++) for (const p of L) for (let b = 7; b >= 0; b--) flow.push(p[i] >> b & 1);
  const N = 21 + v * 4, base = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N) base[r][c] = x ? 1 : 0; };
  for (const [r, c] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { const q = Math.max(Math.abs(i), Math.abs(j)); set(r + i, c + j, q < 2 || q === 3); } // 세 모서리
  if (v) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(N - 7 + i, N - 7 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const form = (m, mask) => { let x = mask << 10; for (let i = 14; i > 9; i--) if (x >> i & 1) x ^= 0x537 << i - 10; x = (mask << 10 | x) ^ 0x5412; const b = i => x >> i & 1; // 오류 고침 M 은 00
    for (let i = 0; i < 8; i++) { m[8][N - 1 - i] = b(i); m[i < 6 ? i : i + 1][8] = b(i); } for (let i = 8; i < 15; i++) { m[N - 15 + i][8] = b(i); m[8][i === 8 ? 7 : 14 - i] = b(i); } m[N - 8][8] = 1; };
  form(base, 0); const free = base.map(r => r.map(x => x === null));
  const made = MASK.map((f, id) => { const m = base.map(r => [...r]); let n = 0; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const q of [c, c - 1]) if (free[r][q]) m[r][q] = (flow[n++] || 0) ^ (f(r, q) === 0 ? 1 : 0); } } form(m, id); return m; });
  return made.reduce((a, b) => ugly(b) < ugly(a) ? b : a);
}
export const qrSvg = (text, label) => { const m = qr(text), N = m && m.length + 8; return m ? `<svg class="qr" viewBox="0 0 ${N} ${N}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${N}v${N}H0z"/><path fill="#0b1524" d="${m.map((r, y) => r.map((x, c) => x ? `M${c + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>` : ''; }; // 둘레 4칸은 비워 둔다
