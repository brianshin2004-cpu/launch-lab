// 숫자 표기 (화면 없이도 쓰는 부분)
export const int = x => Math.round(x).toLocaleString('ko-KR');
export const won = x => { const a = Math.abs(x), g = x < 0 ? '-' : ''; if (a >= 1e8) return `${g}${(a / 1e8).toFixed(a >= 1e9 ? 1 : 2).replace(/\.?0+$/, '')}억원`; if (a >= 1e5) return `${g}${int(a / 1e4)}만원`; return `${g}${int(a)}원`; };
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
