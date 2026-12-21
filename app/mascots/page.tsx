// 개발용 미리보기: 카테고리 16종 × 희귀도 5단계 마스코트. 배포 빌드에서는 404.
import { notFound } from "next/navigation";
import { GAME_CATEGORIES } from "@/lib/genrank/config";
import { BrandCharacter } from "../_components/BrandCharacter";
import type { Rarity } from "@/lib/economy/constants";

const RARITIES: Rarity[] = ["common", "rare", "epic", "legendary", "mythic"];

export default function MascotsPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="p-3 text-white">
      <h1 className="mb-2 font-black">마스코트 미리보기</h1>
      <div className="grid grid-cols-[90px_repeat(5,130px)] items-center gap-1 text-[10px]">
        {GAME_CATEGORIES.map((c) => (
          <div key={c.key} className="contents">
            <span>{c.icon} {c.label}</span>
            {RARITIES.map((r, i) => (
              <div key={r} className="flex justify-center">
                <BrandCharacter category={c.key} name={`${c.label}${i}`} color={c.color} rarity={r} size={110} animate cosmetic={i === 1 && c.key.includes("toys") ? "gold" : "none"} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}
