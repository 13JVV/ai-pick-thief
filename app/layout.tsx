import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/bagel-fat-one/400.css";
import "./globals.css";
import { MascotDefs } from "./_components/BrandCharacter";
import { siteUrl } from "@/lib/site";
import { PAGE_COLOR, THEME_SCRIPT } from "@/lib/client/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI 픽 도둑: 모임에 뭐 사 갈지 훔쳐서 정하는 게임",
  description: "AI 6곳이 실제로 추천한 물건을 매대에서 하나씩 훔쳐 장보기 목록을 만들고, 친구와 바꿔치기하고, 내 가게에 진열하는 게임. 데이터 출처: GenRank.com",
  openGraph: {
    siteName: "AI 픽 도둑",
    type: "website",
    locale: "ko_KR",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: PAGE_COLOR.light,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <MascotDefs />
        {children}
      </body>
    </html>
  );
}
