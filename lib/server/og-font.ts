// 공유 이미지용 한글 글꼴(Noto Sans KR, SIL OFL). 쓰는 글자만 받아 작게 유지한다. 못 받으면 기본 글꼴로 그린다.
export async function koreanFont(text: string): Promise<ArrayBuffer | null> {
  const chars = [...new Set(text)].join("");
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@900&text=${encodeURIComponent(chars)}`)).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}
