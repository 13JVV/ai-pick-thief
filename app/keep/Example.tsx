// 첫 화면 아래 예시: 숨기고, 보내고, 결과를 보고, 이어서 하는 일까지 이번 주 진짜 추천으로 보여 준다.
import Link from "next/link";
import { josa } from "@/lib/client/format";
import { KIND, SIZE, cardText, liveText, mateOf, reportOf, tellText, type GiverItem, type KeepItem } from "@/lib/keep";
import { GiftArt, tones } from "./GiftArt";
import s from "./keep.module.css";
import n from "./next.module.css";
import { Order } from "./Report";

/** picks: 진열장의 여섯 개와, 있으면 그다음으로 많이 추천한 하나. 그 하나를 사려던 사람의 이야기로 보여 준다 */
export function Example({ picks, kind, weekLabel }: { picks: KeepItem[]; kind?: string; weekLabel: string }) {
  const def = kind ? KIND[kind] : null;
  const who = def?.who ?? "엄마";
  const extra = picks[SIZE] ?? picks[SIZE - 1];
  const mine: GiverItem = { name: extra.name, art: extra.art, from: "me" };
  // 보낸 사람이 볼 모양 그대로: AI 추천 다섯 개 사이 네 번째 칸에 내 것
  const items: GiverItem[] = [...picks.slice(0, 3), mine, ...picks.slice(3, 5)].map((p) => (p.from === "me" ? mine : (p as GiverItem)));
  const order = [4, 1, 5, 2, 0, 3];
  const tone = tones(items);
  const r = reportOf(items, order, who);
  const old = who !== "친구";
  return (
    <section className="pt-11" id="how">
      <h2 className="title text-[26px]">이렇게 떠봐요</h2>
      <p className="mt-1 text-[15px] text-fg/85">{who}에게 {josa(mine.name, ["을", "를"])} 드릴까 고민하는 사람의 예시예요. 상품은 모두 {weekLabel}에 AI가 실제로 추천했고, 내준 순서만 지어냈어요.</p>
      <ol className={n.story}>
        <li>
          <h3>숨겨요</h3>
          <p>이번 주 AI 추천 다섯 개 사이에 섞여요. ‘내 것’은 나한테만 보여요.</p>
          <ul className={`${s.shelf} ${s.small} ${n.room}`}>
            {items.map((it, i) => (
              <li key={it.name} data-mine={it.from === "me" || undefined}>
                <span>
                  <GiftArt art={it.art} tone={tone[i]} size={42} className={s.art} />
                  <b>{it.name}</b>
                </span>
                {it.from === "me" && <em>내 것</em>}
              </li>
            ))}
          </ul>
        </li>
        <li>
          <h3>보내요</h3>
          <p className={n.talk}>도둑이 와서 하나만 남기고 다 가져간대. 뭐 지킬래?</p>
          <p className="mt-3">{josa(who, ["이", "가"])} 덜 아까운 것부터 내줘요. 고르는 동안 내 화면의 진열장도 하나씩 비어요. {who} 화면에는 고르는 순서가 보낸 쪽에 보인다고 적혀 있어요.</p>
          <ul className={`${s.shelf} ${s.small} ${n.room}`} aria-label="고르는 동안 내 화면">
            {items.map((it, i) => (
              <li key={it.name} data-mine={it.from === "me" || undefined} data-gone={order.slice(0, 3).includes(i) || undefined}>
                <span>
                  <GiftArt art={it.art} tone={tone[i]} size={42} className={s.art} />
                  <b>{it.name}</b>
                </span>
                {it.from === "me" && <em>내 것</em>}
              </li>
            ))}
          </ul>
          <p>{liveText(order.slice(0, 3), 3, SIZE, true)}</p>
        </li>
        <li>
          <h3>나만 봐요</h3>
          <p>
            {r.title}. {r.text}
          </p>
          <Order items={items} order={order} top={3} />
        </li>
        <li>
          <h3>이어서 해요</h3>
          <p>결과 아래에서 가격을 찾고, {mateOf(who)}에게 알리고, 선물에 끼울 쪽지를 가져가요.</p>
          <dl className={n.after}>
            <dt>{mateOf(who)}에게</dt>
            <dd>{tellText(items, order, who)}</dd>
            <dt>{old ? "쪽지에" : "카드에"}</dt>
            <dd>{cardText(items, order, who)}</dd>
          </dl>
        </li>
      </ol>
      <p className="mt-3 text-[15px] leading-relaxed text-fg/85">{josa(mateOf(who), ["이", "가"])} 있으면 불러서 같이 숨길 수 있어요. 서로 뭘 숨겼는지는 안 보이고, 똑같은 선물일 때만 알려 줘요.</p>
      <Link href={`/?who=${encodeURIComponent(who)}`} className="gbtn mt-4 h-14 w-full text-[19px]" data-testid="start">
        내 선물 숨기러 가기
      </Link>
    </section>
  );
}
