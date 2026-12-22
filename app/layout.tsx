import type { Metadata, Viewport } from "next";
import "./globals.css";
import { MascotDefs } from "./_components/BrandCharacter";
import { PAGE_COLOR, THEME_SCRIPT } from "@/lib/client/theme";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AI 픽 도둑: AI가 추천한 브랜드를 훔쳐라",
  description: "AI 6곳이 이번 주 추천한 브랜드를 훔쳐 내 가게를 키우는 웹 타이쿤. 실제 GenRank.com 주간 AI 추천 데이터가 게임 규칙이 됩니다.",
  openGraph: {
    title: "AI 픽 도둑",
    description: "AI 6곳이 이번 주 추천한 브랜드를 훔쳐 내 가게를 키우는 게임 · 데이터 출처: GenRank.com",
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
