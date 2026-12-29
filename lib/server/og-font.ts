// 공유 이미지용 한글 글꼴(Noto Sans KR, SIL OFL). 쓰는 글자만 받아 작게 유지한다.
// Google Fonts 가 늦거나 막히면 함께 배포한 Pretendard 파일로 그린다(글꼴이 하나도 없으면 이미지 만들기가 실패한다).
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
  if (!res.ok) throw new Error(`글꼴 응답 ${res.status}`);
  return res;
};

let local: Promise<Buffer> | null = null;
const localFont = () => (local ??= readFile(join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Black.woff")));

export async function koreanFont(text: string): Promise<ArrayBuffer | Buffer> {
  const chars = [...new Set(text)].join("");
  try {
    const css = await (await get(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@900&text=${encodeURIComponent(chars)}`)).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    if (!url) throw new Error("글꼴 주소 없음");
    return await (await get(url)).arrayBuffer();
  } catch {
    return localFont();
  }
}
