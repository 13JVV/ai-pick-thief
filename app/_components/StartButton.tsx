"use client";
// 시작 버튼. 뒤에 숨어 있던 도둑이 버튼을 훔쳐 달아나고, 다음 화면이 준비될 때까지 계속 뛴다.
// - 이동은 Link 그대로라서 새 탭 열기·스크립트 없는 환경에서도 동작한다
// - 훔치는 동작(0.8초)이 보일 만큼만 기다렸다가 이동하고, 그 사이에 다음 화면을 미리 받아 둔다
// - 동작 줄이기 설정이면 기다리지 않고 바로 이동한다
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/client/fx";
import { sfx } from "@/lib/client/sound";
import { Thief } from "./Thief";

const STEAL_MS = 800;

export function StartButton({ href, label, tag, gone = "버튼을 도둑맞았어요!" }: { href: string; label: string; tag?: string; gone?: string }) {
  const router = useRouter();
  const [stolen, setStolen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className={`heist ${stolen ? "heist-go" : ""}`} data-testid="start">
      <span className="heist-spot" aria-hidden>
        {gone}
      </span>
      <Link
        href={href}
        className="heist-link"
        onNavigate={(e) => {
          if (reducedMotion()) return;
          e.preventDefault();
          if (stolen) return;
          setStolen(true);
          router.prefetch(href);
          if (localStorage.getItem("apt_sound") !== "off") sfx.pickup();
          timer.current = setTimeout(() => router.push(href), STEAL_MS);
        }}
      >
        <span className="heist-carrier">
          <span className="heist-thief" aria-hidden>
            <Thief size={92} carrying />
          </span>
          <span className="heist-face gbtn">
            <span className="inked">{label}</span>
            {tag && <span className="heist-tag">{tag}</span>}
          </span>
          <span className="heist-paws" aria-hidden />
        </span>
      </Link>
    </div>
  );
}

/** 불러오는 화면: 훔친 버튼을 들고 뛰는 도둑이 이어서 나온다 */
export function ThiefRun({ children }: { children: React.ReactNode }) {
  return (
    <div className="run-scene">
      <div className="run-pair" aria-hidden>
        <span className="run-loot gbtn"><b className="inked">바로 시작</b></span>
        <Thief size={92} carrying />
      </div>
      <div className="run-ground" aria-hidden />
      {children}
    </div>
  );
}
