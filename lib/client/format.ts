// 숫자·시간 표시
export function coins(n: number): string {
  const v = Math.floor(n);
  if (v >= 1e8) return `${trim(v / 1e8)}억`;
  if (v >= 1e4) return `${trim(v / 1e4)}만`;
  return v.toLocaleString("ko-KR");
}

export function rate(n: number): string {
  if (n >= 1e4) return coins(n);
  if (n >= 100) return Math.round(n).toLocaleString("ko-KR");
  return (Math.round(n * 10) / 10).toLocaleString("ko-KR");
}

function trim(n: number) {
  return n >= 100 ? Math.floor(n).toLocaleString("ko-KR") : (Math.floor(n * 10) / 10).toString();
}

export function duration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}분 ${s % 60 ? `${s % 60}초` : ""}`.trim();
  const h = Math.floor(m / 60);
  return `${h}시간 ${m % 60 ? `${m % 60}분` : ""}`.trim();
}

export function ago(ms: number): string {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

/** 받침 유무로 조사 고르기: 을/를, 이/가 */
export function josa(word: string, pair: [string, string]): string {
  const ch = word.trim().at(-1) ?? "";
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${word}${pair[0]}(${pair[1]})`;
  return word + (code % 28 ? pair[0] : pair[1]);
}
