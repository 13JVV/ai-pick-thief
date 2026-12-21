import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // GenRank API 키는 서버 전용. NEXT_PUBLIC_ 접두사로 절대 노출하지 않는다.
  serverExternalPackages: [],
};

export default nextConfig;
