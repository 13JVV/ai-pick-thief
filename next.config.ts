import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // GenRank API 키는 서버 전용. NEXT_PUBLIC_ 접두사로 절대 노출하지 않는다.
  serverExternalPackages: [],
  // 미리보기 이미지의 예비 글꼴. 코드에서 경로로 읽으므로 배포 묶음에 직접 넣는다
  outputFileTracingIncludes: { "/**": ["./node_modules/pretendard/dist/web/static/woff/Pretendard-Black.woff"] },
};

export default nextConfig;
