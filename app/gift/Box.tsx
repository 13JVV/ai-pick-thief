// 선물 상자: 열리면 뚜껑이 튀어 오른다
import { Box as Art } from "./BoxArt";
import s from "./gift.module.css";

export function Box({ open, tone, className = "" }: { open: boolean; tone: number; className?: string }) {
  return <Art open={open} tone={tone} className={`${s.svg} ${className}`} lid={s.lid} />;
}
