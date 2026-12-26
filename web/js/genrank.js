// 젠랭크 응답 -> 시뮬레이션이 쓰는 시장 신호. 원본 수치는 그대로 두고 계산값은 따로 담는다.
import { SOURCE_TYPES } from './markets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = x => (Number.isFinite(+x) ? +x : 0);

export function difficultyOf(comp) {
  if (!comp.length) return 0.4;
  const all = comp.reduce((a, c) => a + c.mentions, 0);
  const top = comp.slice(0, 5);
  const avg = top.reduce((a, c) => a + c.rate, 0) / top.length;
  const conc = all ? top.reduce((a, c) => a + c.mentions, 0) / all : 0;
  return clamp(0.1 + 0.6 * avg + 0.3 * conc, 0.1, 0.95);
}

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
    volume: num(q.signals?.naver_pc) + num(q.signals?.naver_mobile) + num(q.signals?.google),
  })).sort((a, b) => b.volume - a.volume);
  const volume = qs.reduce((a, q) => a + q.volume, 0);
  return {
    source, week: matrix?.window?.to_week || citations?.week_start || null,
    surfaces: (matrix?.surfaces || []).map(s => s.name),
    comp, types,
    domains: (citations?.domains || []).slice(0, 8).map(d => ({ domain: d.domain, type: d.type, responses: num(d.responses) })),
    questions: qs, questionsTotal: num(questions?.total) || qs.length, volume,
    difficulty: difficultyOf(comp),
    demandMult: volume > 0 ? clamp(0.6 + 0.2 * (Math.log10(volume) - 2), 0.5, 1.5) : 1,
  };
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

// 일본어판 주소 규칙은 확인하지 못해 링크를 걸지 않는다
const SITE = { ko: 'ko-kr', en: 'en-us' };
export const link = (index, kind, slug) => SITE[index] ? `https://www.genrank.com/${SITE[index]}/${kind}/${encodeURIComponent(slug)}` : null;
