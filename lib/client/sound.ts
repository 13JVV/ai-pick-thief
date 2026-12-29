// 효과음: 외부 음원 없이 Web Audio 로 직접 합성(저작권 걱정 없음).
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = "square", gain = 0.06, delay = 0, slideTo?: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  /** 초인종 딩동 */
  bell() {
    tone(784, 0.5, "triangle", 0.09);
    tone(622, 0.7, "triangle", 0.09, 0.32);
  },
  buy() {
    tone(660, 0.08, "square");
    tone(990, 0.12, "square", 0.05, 0.07);
  },
  coin() {
    tone(1320, 0.06, "triangle", 0.04);
  },
  error() {
    tone(220, 0.15, "sawtooth", 0.05, 0, 140);
  },
  pickup() {
    tone(440, 0.1, "triangle", 0.07, 0, 880);
  },
  caught() {
    tone(300, 0.3, "sawtooth", 0.07, 0, 90);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, "square", 0.05, i * 0.1));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, 0.18, "triangle", 0.06, i * 0.14));
  },
  step() {
    tone(180, 0.03, "triangle", 0.02);
  },
  /** 등급 공개 사다리: 단계마다 한 음씩 올라감 */
  tick(level: number) {
    tone(392 * 2 ** (level * 0.25), 0.09, "triangle", 0.05);
  },
  heartbeat() {
    tone(70, 0.12, "sine", 0.18);
    tone(60, 0.14, "sine", 0.14, 0.16);
  },
  rare() {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.1, "triangle", 0.05, i * 0.06));
  },
};
