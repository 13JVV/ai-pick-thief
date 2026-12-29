import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/bagel-fat-one/400.css";
import "./globals.css";
import { MascotDefs } from "./_components/BrandCharacter";
import { siteUrl } from "@/lib/site";
import { PAGE_COLOR, THEME_SCRIPT } from "@/lib/client/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI 픽 도둑: 이 장난감, 아기 입에 들어갈까?",
  description: "휴대폰 화면에 실제 크기 구멍을 띄워, AI가 추천한 장난감의 조각이 아기가 삼킬 수 있는 크기인지 재 보세요. 데이터 출처: GenRank.com",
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
