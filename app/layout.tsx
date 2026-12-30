import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/bagel-fat-one/400.css";
import "./globals.css";
import { MascotDefs } from "./_components/BrandCharacter";
import { siteUrl } from "@/lib/site";
import { PAGE_COLOR, THEME_SCRIPT } from "@/lib/client/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI 픽 도둑: 하나만 지켜! 선물 몰래 떠보기",
  description: "살 선물을 AI 추천 속에 몰래 섞어 보내면, 받을 사람이 무엇을 끝까지 지키는지 나만 알 수 있어요. 데이터 출처: GenRank.com",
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
