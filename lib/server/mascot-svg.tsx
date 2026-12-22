// 공유 카드(OG 이미지)용: 화면과 같은 마스코트를 SVG 데이터 주소로. 공용 clipPath·그라데이션 중 쓰는 것만 안에 넣는다.
import type { ComponentProps } from "react";
import { BrandCharacter, MascotDefs } from "@/app/_components/BrandCharacter";

export async function mascotDataUrl(props: ComponentProps<typeof BrandCharacter>): Promise<string> {
  // 서버 컴포넌트 묶음에서는 react-dom/server 를 정적으로 가져올 수 없어 필요할 때 불러온다
  const { renderToStaticMarkup } = await import("react-dom/server");
  const svg = renderToStaticMarkup(<BrandCharacter {...props} />);
  const defs = renderToStaticMarkup(<MascotDefs />);
  const used = [...new Set([...svg.matchAll(/url\(#([\w-]+)\)/g)].map((m) => m[1]))]
    .map((id) => defs.match(new RegExp(`<(clipPath|radialGradient) id="${id}">.*?</\\1>`))?.[0] ?? "")
    .join("");
  const full = svg.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/>/, `><defs>${used}</defs>`);
  return `data:image/svg+xml;base64,${Buffer.from(full).toString("base64")}`;
}
