// 화면·창 제목: 리본 위에 아이콘이 튀어나온 모양
import { GameIcon, type IconName } from "./GameIcon";

export function TabHead({ icon, title, side, as: H = "h2" }: { icon: IconName; title: string; side?: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-2">
      <H className="tape inked">
        <GameIcon name={icon} size={46} className="tape-icon" />
        {title}
      </H>
      {side && <div className="shrink-0 text-right text-[13px] font-bold">{side}</div>}
    </div>
  );
}
