// 숫자 표기 (화면 없이도 쓰는 부분)
export const int = x => Math.round(x).toLocaleString('ko-KR');
export const won = x => { const a = Math.abs(x), g = x < 0 ? '-' : ''; if (a >= 1e8) return `${g}${(a / 1e8).toFixed(a >= 1e9 ? 1 : 2).replace(/\.?0+$/, '')}억원`; if (a >= 1e5) return `${g}${int(a / 1e4)}만원`; return `${g}${int(a)}원`; };
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;

// 실제로 플레이한 만큼만 말한다: 1달이면 '이번 달', 2달이면 '최근 2개월'
export const recent = (n, max) => n > 1 ? `최근 ${Math.min(n, max)}개월` : '이번 달';

// 받침에 맞는 조사. 한글이 아니면 받침이 없는 것으로 본다. '으로/로'는 ㄹ 받침도 '로'
export const josa = (w, a, b) => { const c = String(w).trim().slice(-1).charCodeAt(0), k = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return `${w}${k && !(a === '으로' && k === 8) ? a : b}`; };
// 이 브라우저의 저장 공간. 막아 둔 브라우저에서는 꺼내는 것만으로도 오류가 나므로 여기서 받는다
export const store = () => { try { return localStorage; } catch { return null; } };
