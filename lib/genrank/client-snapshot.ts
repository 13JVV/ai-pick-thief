// 화면으로 보내는 스냅숏: 게임에 필요한 필드만(점수 원값은 빼고 등급·특성·게임 수입만).
import type { Snapshot } from "./snapshot.ts";

export type ClientSnapshot = Omit<Snapshot, "categories"> & {
  categories: (Omit<Snapshot["categories"][number], "brands"> & {
    brands: Omit<Snapshot["categories"][number]["brands"][number], "score">[];
  })[];
};

export function toClientSnapshot(s: Snapshot): ClientSnapshot {
  return {
    ...s,
    categories: s.categories.map((c) => ({
      ...c,
      brands: c.brands.map(({ score: _score, ...b }) => b),
    })),
  };
}
