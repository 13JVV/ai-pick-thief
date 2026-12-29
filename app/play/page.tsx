import { Game } from "./_ui/Game";

export const metadata = { title: "플레이 | AI 픽 도둑" };

export default async function PlayPage({ searchParams }: { searchParams: Promise<{ raid?: string; bag?: string }> }) {
  const { raid, bag } = await searchParams;
  return <Game raidTarget={raid?.slice(0, 20)} bagCode={bag?.slice(0, 200)} />;
}
