import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource/bagel-fat-one/400.css";
import "./globals.css";
import { MascotDefs } from "./_components/BrandCharacter";
import { siteUrl } from "@/lib/site";
import { PAGE_COLOR, THEME_SCRIPT } from "@/lib/client/theme";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI 픽 도둑: 이 선물, AI가 골랐지?",
  description: "내 선물이 다른 사람과 겹치는지 미리 보세요. 뭘 샀는지는 숨기고 겹쳤는지만 알려 줘요. 데이터 출처: GenRank.com",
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
