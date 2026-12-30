// 닉네임 규칙: 2~10자, 한글·영문·숫자만, 금칙어·브랜드 이름 금지(전 연령 게임).

const BANNED = [
  "시발", "씨발", "ㅅㅂ", "병신", "ㅂㅅ", "개새", "새끼", "좆", "존나", "지랄", "미친", "니미", "느금", "애미", "애비",
  "섹스", "야동", "성인", "자지", "보지", "fuck", "shit", "bitch", "sex", "porn", "nigg", "dick", "pussy",
  "운영자", "관리자", "admin", "genrank", "젠랭크", "운영진", "심사위원",
];

const ADJ = ["번개", "몰래", "살금", "반짝", "재빠른", "조용한", "용감한", "꼼꼼한", "날쌘", "엉뚱한"];
const NOUN = ["너구리", "고양이", "다람쥐", "여우", "펭귄", "수달", "판다", "부엉이", "햄스터", "족제비"];

export function randomNickname(rand = Math.random): string {
  return `${ADJ[Math.floor(rand() * ADJ.length)]}${NOUN[Math.floor(rand() * NOUN.length)]}${Math.floor(rand() * 900 + 100)}`;
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[\s._\-0-9]/g, "");
}

export function hasBanned(s: string): boolean {
  const norm = normalize(s);
  return BANNED.some((b) => norm.includes(normalize(b)));
}

/** 문제가 있으면 사람 말로 된 이유, 괜찮으면 null */
export function checkNickname(name: string, brandNames: string[] = []): string | null {
  const n = name.trim();
  if (n.length < 2 || n.length > 10) return "닉네임은 2~10자로 지어 주세요";
  if (!/^[가-힣a-zA-Z0-9]+$/.test(n)) return "한글, 영문, 숫자만 쓸 수 있어요";
  const norm = normalize(n);
  if (hasBanned(n)) return "쓸 수 없는 말이 들어 있어요";
  const brand = brandNames.find((b) => {
    const nb = normalize(b);
    return nb.length >= 2 && (norm.includes(nb) || nb === norm);
  });
  if (brand) return "브랜드나 회사 이름은 닉네임으로 쓸 수 없어요";
  return null;
}
