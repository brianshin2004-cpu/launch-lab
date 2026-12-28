// 젠랭크 응답 -> 시뮬레이션이 쓰는 시장 신호. 원본 수치는 그대로 두고 계산값은 따로 담는다.
import { SOURCE_TYPES } from './markets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = x => (Number.isFinite(+x) ? +x : 0);

export function difficultyParts(comp) {
  if (!comp.length) return null;
  const all = comp.reduce((a, c) => a + c.mentions, 0);
  const top = comp.slice(0, 5);
  const avg = top.reduce((a, c) => a + c.rate, 0) / top.length;
  const conc = all ? top.reduce((a, c) => a + c.mentions, 0) / all : 0;
  return { avg, conc, value: clamp(0.1 + 0.6 * avg + 0.3 * conc, 0.1, 0.95) };
}
export const difficultyOf = comp => difficultyParts(comp)?.value ?? 0.4;

export function signals(matrix, citations, questions, source = 'genrank') {
  const comp = (matrix?.rows || []).filter(r => r.rank != null).map(r => {
    const trials = num(r.total?.trials), mentions = num(r.total?.mentions);
    return { name: String(r.name), slug: r.slug, rank: r.rank, trials, mentions, rate: trials ? mentions / trials : 0 };
  });
  const types = (citations?.types || []).map(t => {
    const a = t.by_model || [];
    const answers = a.reduce((x, m) => x + num(m.answers), 0), responses = a.reduce((x, m) => x + num(m.responses), 0);
    return { type: t.type, responses, answers, share: answers ? responses / answers : 0 };
  }).filter(t => SOURCE_TYPES[t.type]).sort((a, b) => b.share - a.share);
  const qs = (questions?.questions || []).filter(q => q.status !== 'retired').map(q => ({
    text: String(q.text), slug: q.slug, intent: q.intent,
    volume: q.volume != null ? num(q.volume) : num(q.signals?.naver_pc) + num(q.signals?.naver_mobile) + num(q.signals?.google),
  })).sort((a, b) => b.volume - a.volume);
  const volume = qs.reduce((a, q) => a + q.volume, 0);
  return {
    source, week: matrix?.window?.to_week || citations?.week_start || null,
    surfaces: (matrix?.surfaces || []).map(s => s.name),
    comp, types,
    domains: (citations?.domains || []).slice(0, 8).map(d => ({ domain: d.domain, type: d.type, responses: num(d.responses) })),
    questions: qs, questionsTotal: num(questions?.total) || qs.length, volume,
    difficulty: matrix?.difficulty ?? difficultyOf(comp), // 보관본은 상위 10개뿐이라 전체로 계산해 둔 값을 쓴다
    demandMult: volume > 0 ? clamp(0.6 + 0.2 * (Math.log10(volume) - 2), 0.5, 1.5) : 1,
  };
}

// AI 답변 글에서 가격을 찾는다. 원화로 바꿀 때는 가정 환율을 쓴다.
export const RATE = { ko: 1, en: 1400, ja: 9.3 };
export function pricesIn(text, lang) {
  const out = [], n = x => parseFloat(String(x).replace(/,/g, '')); let t = String(text || ''), m;
  if (lang === 'ko') {
    t = t.replace(/(\d+(?:\.\d+)?)\s*(?:~|-|–|에서)\s*(\d+(?:\.\d+)?)\s*만\s*원/g, '$1만원 $2만원');
    const a = /(\d+(?:\.\d+)?)\s*만\s*(?:(\d)\s*천)?\s*(\d{1,3}(?:,\d{3})|\d{3,4})?\s*원/g;
    while ((m = a.exec(t))) out.push(n(m[1]) * 1e4 + (m[2] ? +m[2] * 1000 : 0) + (m[3] ? n(m[3]) : 0));
    t = t.replace(a, ' '); // 이미 센 것은 지운다
    const b = /(?:^|[^\d,.만천])(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원/g; while ((m = b.exec(t))) out.push(n(m[1]));
  } else if (lang === 'en') { const a = /\$\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?!\s*(?:million|billion|[mbk]\b))/gi; while ((m = a.exec(t))) out.push(n(m[1]) * RATE.en); }
  else { const a = /(\d{1,3}(?:,\d{3})+|\d{3,7})\s*円/g; while ((m = a.exec(t))) out.push(n(m[1]) * RATE.ja); const b = /[¥￥]\s?(\d{1,3}(?:,\d{3})+|\d{3,7})/g; while ((m = b.exec(t))) out.push(n(m[1]) * RATE.ja); }
  return out.filter(x => x >= 500 && x <= 2e7);
}
export function priceSummary(list) {
  if (list.length < 5) return null;
  const a = [...list].sort((x, y) => x - y), at = p => a[Math.min(a.length - 1, Math.floor(p * a.length))], r = x => Math.round(x / 100) * 100;
  return { n: a.length, lo: r(at(0.25)), mid: r(at(0.5)), hi: r(at(0.75)) };
}

// 젠랭크가 재지 않는 시장: 모두 가정값
export function assumedSignals() {
  const share = { shopping: 0.34, media: 0.32, community: 0.28, social: 0.22, directory: 0.26, portal: 0.12, reference: 0.14, public: 0.05, other: 0.4 };
  return {
    source: 'assume', week: null, surfaces: [], comp: [], domains: [], questions: [], questionsTotal: 0, volume: 0,
    types: Object.entries(share).map(([type, s]) => ({ type, share: s, responses: 0, answers: 0 })).sort((a, b) => b.share - a.share),
    difficulty: 0.45, demandMult: 1,
  };
}

// AI가 가장 많이 인용한 곳 두 가지. 어느 화면이든 이 기준 하나로 말한다: 그 나라의 이 분야 AI 답변 가운데 그 종류의 사이트를 인용한 비율
export const topCites = sig => [...sig.types].filter(t => t.share > 0).sort((a, b) => b.share - a.share).slice(0, 2);
export const citesText = sig => topCites(sig).map(t => `${SOURCE_TYPES[t.type]} ${Math.round(t.share * 100)}%`).join(', ');

// 고른 출처 유형이 그 시장에서 얼마나 인용되는가 (0~1, 계산값)
export function sourceFit(sig, focus) {
  const s = [...sig.types].sort((a, b) => b.share - a.share);
  if (!s.length || !focus.length) return s.length ? 0 : 0.5;
  const best = s.slice(0, focus.length).reduce((a, t) => a + t.share, 0);
  const mine = focus.reduce((a, f) => a + (s.find(t => t.type === f)?.share || 0), 0);
  return best > 0 ? clamp(mine / best, 0, 1) : 0.5;
}

// 시뮬레이션 속 언급률과 가장 가까운 실제 브랜드
export function peerOf(sig, rate) {
  let best = null;
  for (const c of sig.comp) if (c.rate <= rate && (!best || c.rate > best.rate)) best = c;
  return best;
}

const SITE = { ko: 'ko-kr', en: 'en-us', ja: 'ja-jp' };
export const link = (index, kind, slug) => SITE[index] ? `https://www.genrank.com/${SITE[index]}/${kind}/${encodeURIComponent(slug)}` : null;
