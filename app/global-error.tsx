"use client";
// 화면 틀(layout)까지 깨졌을 때의 마지막 안내. 전역 스타일이 없을 수 있어 직접 꾸민다.
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#fff8ee", color: "#3d2a24", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <main style={{ padding: 24 }}>
          <h1 style={{ fontSize: 24 }}>AI 픽 도둑을 열지 못했어요</h1>
          <p>잠시 뒤 다시 시도해 주세요.</p>
          <button onClick={() => retry()} style={{ marginTop: 12, padding: "14px 28px", fontSize: 17, fontWeight: 800 }}>
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}
