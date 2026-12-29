// 화면에 보여 줄 이름. GenRank 이름은 AI 답에 적힌 그대로라 같은 물건이 영어로 올라온 경우가 있어 널리 쓰는 한글 이름으로 바꾼다.
const KO: Record<string, string> = {
  "Häagen-Dazs": "하겐다즈",
  "Orion Pocachip Original": "포카칩 오리지널",
  "Nongshim Potato Chips Original": "농심 포테토칩",
  "Lay's Classic Potato Chips": "레이즈 클래식",
  "Ben & Jerry's Chocolate Chip Cookie Dough": "벤앤제리스 초콜릿칩 쿠키도우",
  "Ben & Jerry’s Half Baked": "벤앤제리스 하프 베이크드",
  "Mario Kart 8 Deluxe": "마리오 카트 8 디럭스",
  "Overcooked! All You Can Eat": "오버쿡드! 올 유 캔 잇",
  "Super Mario Party Jamboree": "슈퍼 마리오 파티 잼버리",
  "Nintendo Switch Sports": "닌텐도 스위치 스포츠",
  "Nintendo Switch": "닌텐도 스위치",
  "Sanrio characters": "산리오 캐릭터",
  Blokus: "블로커스",
  "Zingo!": "징고",
  "Outfoxed!": "아웃폭스드",
  Ansan: "안산(서울)",
  Squishmallows: "스퀴시멜로우",
  "LEGO building system": "레고",
};

/** 이름 뒤에 붙은 설명 괄호: "뽀로로 (캐릭터)" → "뽀로로" */
const NOTE = /\s*\([^)]*(캐릭터|전문점|브랜드|그림책|완구|학습만화|넷플릭스|Graeter|Jeni)[^)]*\)$/;

export const displayName = (name: string) => KO[name] ?? name.replace(NOTE, "").replace(/^《(.+)》$/, "$1");

/** 물건이 아니라 가게·쇼핑몰·기기 이름인 것. 매대에는 올리지 않는다 */
const NOT_GOODS = new Set(["CU", "GS25", "세븐일레븐", "이마트24", "노브랜드", "Temu", "테무", "쿠팡", "다이소", "POIZON", "Apple Mac", "TY", "KBS", "MBN", "SBS", "MBC", "이마트", "홈플러스", "코스트코", "마켓컬리", "컬리"]);

/** 매대에 올릴 만한 짧은 물건 이름인지(긴 쇼핑몰 상품명, 등산 경로 문장, 용량 표기는 뺀다) */
export function shelfReady(name: string): boolean {
  const n = displayName(name);
  return /[가-힣]/.test(n) && n.length <= 17 && !NOT_GOODS.has(name) && !/[➔→/+【】[\]|]|\d+\s?(g|ml|mL|개입|종|kg|세트)|마켓|unspecified/.test(n);
}
