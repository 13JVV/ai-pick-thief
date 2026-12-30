import s from "./gift.module.css";

/** 문 안쪽 잔치 깃발 */
export function Bunting() {
  const c = ["#ff8d6a", "#fffdf8", "#7cc9a4", "#ffd35c", "#fffdf8", "#ff8d6a", "#7cc9a4", "#fffdf8", "#ffd35c"];
  return (
    <svg className={s.flags} viewBox="0 0 360 34" preserveAspectRatio="none" aria-hidden>
      <path d="M0 3Q180 24 360 3" fill="none" stroke="#33231f" strokeWidth="2.5" />
      {c.map((f, i) => {
        const x = 12 + i * 38;
        const y = 3 + 10.5 * (1 - ((x + 14 - 180) / 180) ** 2);
        return <path key={i} d={`M${x} ${y - 1}h28l-14 19z`} fill={f} stroke="#33231f" strokeWidth="2.5" strokeLinejoin="round" />;
      })}
    </svg>
  );
}
