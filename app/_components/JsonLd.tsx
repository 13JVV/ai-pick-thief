// 검색 엔진이 읽는 구조화 데이터. "<" 를 바꿔 스크립트가 끊기지 않게 한다
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}
