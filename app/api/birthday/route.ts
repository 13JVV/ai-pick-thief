// 생일을 달력 파일로 돌려준다. 날짜는 파일을 만들 때만 쓰고 저장하지 않는다.
import { birthdayIcs, parseBirthday } from "@/lib/birthday";
import { siteUrl } from "@/lib/site";

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const b = parseBirthday({ who: q.get("who"), month: q.get("m"), day: q.get("d"), lunar: q.get("lunar") === "1" });
  if (!b) return Response.json({ error: "생일의 월과 일을 다시 골라 주세요" }, { status: 400 });
  return new Response(birthdayIcs(b, siteUrl), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="birthday.ics"', "Cache-Control": "no-store" },
  });
}
