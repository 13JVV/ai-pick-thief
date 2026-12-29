// 털이 미니게임(Phaser 3, 탑다운). 입구 → 받침대의 브랜드 집기 → 출구로 탈출.
// 들고 있으면 등급별로 느려지고, 경비 로봇·켜진 레이저에 닿으면 실패. 끈끈이는 2초 느려짐.
// 결과는 서버(/api/raid/end)가 시간·대상·보호막을 다시 검증한다.
//
// 장면 연출(리서치 문서 U6): 나무 바닥·카펫, 손전등 시야(어둠은 바닥에만 깔고 함정·받침대는 늘 보이게),
// 받침대 위 마스코트, 머리 위에 든 브랜드, 남은 5초 심장 박동, 아슬아슬하게 피하면 "아슬!",
// 탈출 도장, 실패하면 브랜드가 통통 튀며 제자리로.
import type Phaser from "phaser";
import { RARITY, type DefenseType, type Rarity } from "@/lib/economy/constants";
import { MAP, PEDESTALS, type Hazard, type RaidLayout, type RaidTargetUnit } from "@/lib/economy/raid";

export interface RaidGameOptions {
  layout: RaidLayout;
  units: (RaidTargetUnit & { color: string; art?: HTMLImageElement })[];
  onPick: (u: RaidTargetUnit) => void;
  onEnd: (pedestal: number | null, outcome: "escaped" | "caught" | "timeout") => void;
  onTick: (remainingMs: number, carrying: boolean, locked: boolean) => void;
  sound: { pickup(): void; caught(): void; step(): void; heartbeat(): void };
  reducedMotion?: boolean;
  /** 방어 배치 화면과 같은 함정 그림. 없으면 도형으로 그린다 */
  sprites?: Partial<Record<DefenseType, HTMLImageElement>>;
  /** 첫 화면과 같은 도둑 너구리 그림. 없으면 도형으로 그린다 */
  thief?: HTMLImageElement;
  /** 화면 색 모드에 맞춘 방 색 */
  dark?: boolean;
}

const T = 56; // 한 칸 픽셀
const W = MAP.cols * T;
const H = MAP.rows * T;
const INK = 0x33231f;
/** 화면 색 모드별 방 색: 밝은 모드는 나무 바닥 + 코랄 카펫, 어두운 모드는 짙은 돌바닥 + 초록 카펫 */
const ROOM = {
  light: { gap: 0xd9b290, plank: 0xf1d6b8, carpet: 0xee9782, trim: 0xfff3e2, wall: 0x9c6248, shade: "rgba(92,48,30,0.4)", cone: 0xff9d3c, coneAlpha: 0.32, stick: 0x3a2620, bg: "#d9b290" },
  dark: { gap: 0x161c19, plank: 0x2b3630, carpet: 0x2c5742, trim: 0xd9e6c9, wall: 0x070a08, shade: "rgba(2,5,3,0.6)", cone: 0xfff3a0, coneAlpha: 0.24, stick: 0xffffff, bg: "#161c19" },
} as const;
const LIGHT_R = 150;
const hex = (c: string) => parseInt(c.replace("#", ""), 16);
/** 고해상도 화면에서 흐리지 않게 캔버스를 Z배로 만들고 카메라를 Z배 확대한다(좌표는 그대로 W×H) */
// 3배는 저사양 기기에서 프레임이 떨어져 2배로 고정
const Z = 2;
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif'; // 비우면 타자기체(Courier)로 나온다

export async function createRaidGame(parent: HTMLElement, opts: RaidGameOptions): Promise<() => void> {
  const PhaserMod = (await import("phaser")).default;
  const calm = !!opts.reducedMotion;
  const room = ROOM[opts.dark ? "dark" : "light"];

  class RaidScene extends PhaserMod.Scene {
    private thief!: Phaser.GameObjects.Container;
    private carried: Phaser.GameObjects.Image | Phaser.GameObjects.Text | null = null;
    private dark!: Phaser.GameObjects.Image;
    private pulse!: Phaser.GameObjects.Image;
    private keys!: Record<string, Phaser.Input.Keyboard.Key>;
    private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
    private joyBase!: Phaser.GameObjects.Arc;
    private joyKnob!: Phaser.GameObjects.Arc;
    private joyOrigin: Phaser.Math.Vector2 | null = null;
    private joyVec = new PhaserMod.Math.Vector2(0, 0);
    private bots: { h: Hazard; obj: Phaser.GameObjects.Container; cone: Phaser.GameObjects.Graphics; px: number; py: number; nearAt: number }[] = [];
    private lasers: { h: Hazard; g: Phaser.GameObjects.Rectangle; glow: Phaser.GameObjects.Rectangle; warn: Phaser.GameObjects.Rectangle; on: boolean }[] = [];
    private stickies: Phaser.Geom.Rectangle[] = [];
    private pedestals: { u: (typeof opts.units)[number]; obj: Phaser.GameObjects.Container; taken: boolean }[] = [];
    private carrying: (typeof opts.units)[number] | null = null;
    private slowUntil = 0;
    private started = -1;
    private done = false;
    private door!: Phaser.GameObjects.Rectangle;
    private lastStep = 0;
    private lastBeat = 0;
    private lastNear = 0;
    private lastReal = 0;

    constructor() {
      super("raid");
    }

    create() {
      this.cameras.main.setZoom(Z).centerOn(W / 2, H / 2);
      this.makeTextures();
      this.drawRoom();

      // 출구
      const ex = MAP.entrance.x * T;
      const exitGlow = this.add.rectangle(ex, H - 10, T * 1.5, 20, 0x22c55e, 0.55).setDepth(2);
      this.add.text(ex, H - 10, "출구 ▼", { resolution: Z, fontFamily: FONT, fontSize: "13px", color: "#fff", fontStyle: "bold", stroke: "#14532d", strokeThickness: 4 }).setOrigin(0.5).setDepth(3);
      if (!calm) this.tweens.add({ targets: exitGlow, alpha: 0.25, yoyo: true, repeat: -1, duration: 700 });
      this.door = this.add.rectangle(ex, H - 10, T * 1.5, 20, 0xef4444, 0.95).setDepth(3).setVisible(opts.layout.lockMs > 0);

      // 함정
      for (const h of opts.layout.hazards) this.addHazard(h);

      // 받침대
      opts.units.forEach((u) => {
        const p = PEDESTALS[u.pedestal];
        if (!p) return;
        const rim = hex(RARITY[u.rarity].color);
        const c = this.add.container(p.x * T, p.y * T).setDepth(4);
        const lvl = ["common", "rare", "epic", "legendary", "mythic"].indexOf(u.rarity);
        if (lvl >= 2) {
          const glow = this.add.image(0, -8, "light").setTint(rim).setAlpha(0.55).setScale(0.32 + lvl * 0.04);
          c.add(glow);
          if (!calm) this.tweens.add({ targets: glow, alpha: 0.25, yoyo: true, repeat: -1, duration: 900 });
        }
        c.add(this.add.ellipse(0, 12, 46, 16, rim).setStrokeStyle(2, INK));
        c.add(this.add.ellipse(0, 9, 46, 14, 0xfffaf0).setStrokeStyle(2, INK));
        const art = this.artFor(u, 44);
        art.setPosition(0, -8);
        c.add(art);
        if (!calm) this.tweens.add({ targets: art, y: -12, yoyo: true, repeat: -1, duration: 700 + lvl * 60, ease: "Sine.easeInOut" });
        c.add(this.add.text(0, 20, short(u.name), { resolution: Z, fontFamily: FONT, fontSize: "10px", color: "#fff", fontStyle: "bold", backgroundColor: "#33231fd9", padding: { x: 3, y: 1 } }).setOrigin(0.5, 0));
        this.pedestals.push({ u, obj: c, taken: false });
      });

      // 도둑 너구리
      this.thief = this.makeThief(MAP.entrance.x * T, MAP.entrance.y * T - 14);

      // 어둠: 바닥 위·물건 아래에만 깐다(함정은 늘 보여야 공정). 가운데가 뚫린 큰 그림 하나를 도둑 위치로 옮긴다
      this.dark = this.add.image(this.thief.x, this.thief.y, "shade").setDepth(1);
      this.pulse = this.add.image(W / 2, H / 2, "vignette").setDisplaySize(W, H).setDepth(20).setAlpha(0);

      // 입력: 방향키·WASD + 가상 조이스틱
      const kb = this.input.keyboard;
      if (kb) {
        this.cursors = kb.createCursorKeys();
        this.keys = kb.addKeys("W,A,S,D") as Record<string, Phaser.Input.Keyboard.Key>;
      }
      this.joyBase = this.add.circle(0, 0, 38, room.stick, 0.15).setStrokeStyle(2, room.stick, 0.45).setVisible(false).setDepth(30);
      this.joyKnob = this.add.circle(0, 0, 18, room.stick, 0.45).setVisible(false).setDepth(31);
      this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
        this.joyOrigin = new PhaserMod.Math.Vector2(p.worldX, p.worldY);
        this.joyBase.setPosition(p.worldX, p.worldY).setVisible(true);
        this.joyKnob.setPosition(p.worldX, p.worldY).setVisible(true);
      });
      this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
        if (!this.joyOrigin || !p.isDown) return;
        const v = new PhaserMod.Math.Vector2(p.worldX - this.joyOrigin.x, p.worldY - this.joyOrigin.y);
        const len = Math.min(38, v.length());
        if (v.length() > 4) v.normalize();
        else v.set(0, 0);
        this.joyVec.copy(v).scale(Math.min(1, len / 30));
        this.joyKnob.setPosition(this.joyOrigin.x + v.x * len, this.joyOrigin.y + v.y * len);
      });
      const release = () => {
        this.joyOrigin = null;
        this.joyVec.set(0, 0);
        this.joyBase.setVisible(false);
        this.joyKnob.setVisible(false);
      };
      this.input.on("pointerup", release);
      this.input.on("pointerupoutside", release);
    }

    /** 손전등 빛·화면 가장자리 붉은 빛·브랜드 그림 텍스처 */
    private makeTextures() {
      const light = this.textures.createCanvas("light", LIGHT_R * 2, LIGHT_R * 2)!;
      const lc = light.getContext();
      const lg = lc.createRadialGradient(LIGHT_R, LIGHT_R, 0, LIGHT_R, LIGHT_R, LIGHT_R);
      lg.addColorStop(0, "rgba(255,255,255,1)");
      lg.addColorStop(0.55, "rgba(255,255,255,0.85)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      lc.fillStyle = lg;
      lc.fillRect(0, 0, LIGHT_R * 2, LIGHT_R * 2);
      light.refresh();

      // 손전등 시야: 맵 2배 크기의 어둠, 가운데만 둥글게 밝다(매 프레임 다시 그리지 않고 위치만 옮김)
      const sw = W * 2;
      const sh = H * 2;
      const shade = this.textures.createCanvas("shade", sw, sh)!;
      const sc = shade.getContext();
      sc.fillStyle = room.shade;
      sc.fillRect(0, 0, sw, sh);
      sc.globalCompositeOperation = "destination-out";
      const sg = sc.createRadialGradient(sw / 2, sh / 2, 0, sw / 2, sh / 2, LIGHT_R);
      sg.addColorStop(0, "rgba(0,0,0,1)");
      sg.addColorStop(0.55, "rgba(0,0,0,0.85)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      sc.fillStyle = sg;
      sc.fillRect(sw / 2 - LIGHT_R, sh / 2 - LIGHT_R, LIGHT_R * 2, LIGHT_R * 2);
      shade.refresh();

      const vig = this.textures.createCanvas("vignette", W, H)!;
      const vc = vig.getContext();
      const vg = vc.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      vg.addColorStop(0, "rgba(239,68,68,0)");
      vg.addColorStop(1, "rgba(239,68,68,0.85)");
      vc.fillStyle = vg;
      vc.fillRect(0, 0, W, H);
      vig.refresh();

      for (const [k, img] of Object.entries(opts.sprites ?? {})) this.textures.addImage(`trap-${k}`, img);
      if (opts.thief) this.textures.addImage("thief", opts.thief);
      for (const u of opts.units) if (u.art && !this.textures.exists(`art-${u.unitId}`)) this.textures.addImage(`art-${u.unitId}`, u.art);
    }

    private artFor(u: (typeof opts.units)[number], size: number): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
      const key = `art-${u.unitId}`;
      if (this.textures.exists(key)) return this.add.image(0, 0, key).setDisplaySize(size, size);
      return this.add.text(0, 0, u.name.slice(0, 2), { resolution: Z, fontFamily: FONT, fontSize: `${Math.round(size * 0.3)}px`, color: "#33231f", fontStyle: "bold" }).setOrigin(0.5);
    }

    /** 나무 바닥 + 받침대 쪽 카펫 + 벽 */
    private drawRoom() {
      const g = this.add.graphics().setDepth(0);
      const plank = T / 2;
      g.fillStyle(room.gap, 1).fillRect(0, 0, W, H);
      for (let row = 0; row * plank < H; row++) {
        const off = (row % 2) * (T * 0.7);
        for (let x = -off; x < W; x += T * 1.4) {
          const shade = room.plank + ((row * 7 + Math.floor(x)) % 3) * 0x030302;
          g.fillStyle(shade, 1).fillRect(x, row * plank, T * 1.4 - 2, plank - 2);
        }
      }
      // 카펫(전시 구역)
      g.fillStyle(room.carpet, 1).fillRoundedRect(6, 6, W - 12, T * 3.45, 14);
      g.lineStyle(3, room.trim, 0.7).strokeRoundedRect(12, 12, W - 24, T * 3.45 - 12, 10);
      // 벽
      g.lineStyle(6, room.wall, 1).strokeRect(3, 3, W - 6, H - 6);
    }

    private makeThief(x: number, y: number) {
      const c = this.add.container(x, y).setDepth(6);
      if (this.textures.exists("thief")) return c.add([this.add.ellipse(0, 17, 30, 8, 0x000000, 0.3), this.add.image(0, -8, "thief").setDisplaySize(56, 56)]);
      const tail = this.add.container(-12, 6);
      tail.add(this.add.ellipse(0, 0, 22, 10, 0x9ca3af).setStrokeStyle(2, INK).setAngle(-30));
      tail.add(this.add.rectangle(-4, -2, 3, 9, 0x374151).setAngle(-30));
      tail.add(this.add.rectangle(4, -6, 3, 9, 0x374151).setAngle(-30));
      c.add(tail);
      c.add(this.add.triangle(-9, -11, 0, 8, 4, 0, 8, 8, 0x9ca3af).setStrokeStyle(2, INK));
      c.add(this.add.triangle(9, -11, 0, 8, 4, 0, 8, 8, 0x9ca3af).setStrokeStyle(2, INK));
      c.add(this.add.circle(0, 0, 14, 0xd1d5db).setStrokeStyle(3, INK));
      c.add(this.add.ellipse(0, -2, 24, 9, 0x1f2937));
      c.add(this.add.circle(-5, -2, 2.6, 0xffffff));
      c.add(this.add.circle(5, -2, 2.6, 0xffffff));
      c.add(this.add.circle(0, 5, 2, INK));
      return c;
    }

    private addHazard(h: Hazard) {
      if (h.type === "guardBot") {
        const cone = this.add.graphics().setDepth(4);
        const c = this.add.container(h.x * T, h.y * T).setDepth(5);
        c.add(this.add.ellipse(0, 12, 30, 8, 0x000000, 0.35));
        if (this.textures.exists("trap-guardBot")) {
          c.add(this.add.image(0, -4, "trap-guardBot").setDisplaySize(42, 42));
          this.bots.push({ h, obj: c, cone, px: c.x, py: c.y, nearAt: 0 });
          return;
        }
        c.add(this.add.rectangle(0, 0, 30, 26, 0x94a3b8).setStrokeStyle(3, INK));
        c.add(this.add.rectangle(0, -2, 20, 8, 0x1e293b));
        const eye = this.add.rectangle(0, -2, 14, 4, 0xef4444);
        c.add(eye);
        c.add(this.add.rectangle(0, -17, 3, 6, INK));
        c.add(this.add.circle(0, -21, 3, 0xfacc15).setStrokeStyle(1.5, INK));
        if (!calm) this.tweens.add({ targets: eye, alpha: 0.4, yoyo: true, repeat: -1, duration: 400 });
        this.bots.push({ h, obj: c, cone, px: c.x, py: c.y, nearAt: 0 });
      } else if (h.type === "laser") {
        const box = (x: number, y: number) => this.add.rectangle(x, y, 10, 10, 0x334155).setStrokeStyle(2, INK).setDepth(5);
        let g, glow, warn;
        if (h.vertical) {
          const x = h.x * T;
          box(x, 6);
          box(x, H - T - 4);
          glow = this.add.rectangle(x, H / 2 - T / 2, 14, H - T, 0xff1744, 0.25).setDepth(4);
          g = this.add.rectangle(x, H / 2 - T / 2, 4, H - T, 0xffe4e6).setDepth(4);
          warn = this.add.rectangle(x, H / 2 - T / 2, 2, H - T, 0xff1744, 0.35).setDepth(4);
        } else {
          const y = h.y * T;
          box(6, y);
          box(W - 6, y);
          glow = this.add.rectangle(W / 2, y, W, 14, 0xff1744, 0.25).setDepth(4);
          g = this.add.rectangle(W / 2, y, W, 4, 0xffe4e6).setDepth(4);
          warn = this.add.rectangle(W / 2, y, W, 2, 0xff1744, 0.35).setDepth(4);
        }
        this.lasers.push({ h, g, glow, warn, on: false });
      } else if (h.type === "sticky") {
        const cx = h.x * T + T / 2;
        const cy = h.y * T + T / 2;
        this.stickies.push(new PhaserMod.Geom.Rectangle(h.x * T + 3, h.y * T + 3, T - 6, T - 6));
        if (this.textures.exists("trap-sticky")) {
          this.add.image(cx, cy, "trap-sticky").setDisplaySize(62, 62).setDepth(2);
          return;
        }
        const g = this.add.graphics().setDepth(2);
        g.fillStyle(0x65a30d, 0.8);
        g.fillCircle(cx - 8, cy - 4, 15).fillCircle(cx + 9, cy + 3, 14).fillCircle(cx - 2, cy + 9, 12);
        g.fillStyle(0xd9f99d, 0.8).fillCircle(cx - 10, cy - 8, 3).fillCircle(cx + 8, cy - 1, 2);
        this.add.text(cx, cy, "끈끈", { resolution: Z, fontFamily: FONT, fontSize: "10px", color: "#1a2e05", fontStyle: "bold" }).setOrigin(0.5).setDepth(2);
      } else if (h.type === "alarm") {
        const ax = h.x * T + T / 2;
        const ay = h.y * T + T / 2;
        const a = this.textures.exists("trap-alarm")
          ? this.add.image(ax, ay, "trap-alarm").setDisplaySize(42, 42).setDepth(5)
          : this.add.text(ax, ay, "경보", { resolution: Z, fontFamily: FONT, fontSize: "22px" }).setOrigin(0.5).setDepth(5);
        if (!calm) this.tweens.add({ targets: a, alpha: 0.3, yoyo: true, repeat: -1, duration: 300 });
      } else if (h.type === "lockDoor") {
        this.add.text(MAP.entrance.x * T + T, H - 12, "잠김", { resolution: Z, fontFamily: FONT, fontStyle: "bold", color: "#33231f", fontSize: "13px" }).setOrigin(0.5).setDepth(5);
      }
    }

    private nearMiss(time: number) {
      if (time - this.lastNear < 1200) return;
      this.lastNear = time;
      const t = this.add
        .text(this.thief.x, this.thief.y - 34, "아슬!", { resolution: Z, fontFamily: FONT, fontSize: "16px", color: "#fde047", fontStyle: "900", stroke: "#33231f", strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(25);
      this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 800, ease: "Cubic.easeOut", onComplete: () => t.destroy() });
    }

    update(time: number, delta: number) {
      if (this.done) return;
      // 프레임이 떨어져도 실제 흐른 시간만큼 움직이게(게임 루프의 delta 는 느린 기기에서 평균·제한돼 실제보다 작아진다)
      const real = performance.now();
      const dt = this.lastReal ? Math.min(250, real - this.lastReal) : delta;
      this.lastReal = real;
      if (this.started < 0) this.started = time; // update 의 time 은 게임 루프 시계라 첫 프레임에서 시작 시각을 잡는다
      const elapsed = time - this.started;
      const remaining = opts.layout.timeLimitMs - elapsed;
      const locked = elapsed < opts.layout.lockMs;
      this.door.setVisible(locked);
      opts.onTick(remaining, !!this.carrying, locked);
      if (remaining <= 0) return this.finish("timeout");

      // 남은 5초: 심장 박동
      if (remaining < 5000 && time - this.lastBeat > 1000) {
        this.lastBeat = time;
        opts.sound.heartbeat();
        if (!calm) this.tweens.add({ targets: this.pulse, alpha: { from: 0.55, to: 0 }, duration: 600, ease: "Cubic.easeOut" });
      }

      // 이동
      let vx = 0;
      let vy = 0;
      const k = this.keys;
      if (this.cursors?.left.isDown || k?.A?.isDown) vx -= 1;
      if (this.cursors?.right.isDown || k?.D?.isDown) vx += 1;
      if (this.cursors?.up.isDown || k?.W?.isDown) vy -= 1;
      if (this.cursors?.down.isDown || k?.S?.isDown) vy += 1;
      const v = new PhaserMod.Math.Vector2(vx, vy);
      if (v.lengthSq() > 0) v.normalize();
      else v.copy(this.joyVec);
      let speed = MAP.speed * T;
      if (this.carrying) speed *= 1 - RARITY[this.carrying.rarity as Rarity].carrySlow;
      if (time < this.slowUntil) speed *= 0.45;
      const nx = PhaserMod.Math.Clamp(this.thief.x + v.x * speed * (dt / 1000), 14, W - 14);
      const ny = PhaserMod.Math.Clamp(this.thief.y + v.y * speed * (dt / 1000), 14, H - 8);
      const moving = nx !== this.thief.x || ny !== this.thief.y;
      if (moving && time - this.lastStep > 260) {
        this.lastStep = time;
        opts.sound.step();
      }
      this.thief.setPosition(nx, ny);
      this.game.canvas.dataset.thief = `${(nx / T).toFixed(2)},${(ny / T).toFixed(2)}`; // e2e 가 위치를 보고 조작한다(칸 단위)
      if (v.x !== 0) this.thief.scaleX = v.x < 0 ? -1 : 1;
      this.thief.scaleY = moving && !calm ? 1 + Math.sin(time / 60) * 0.06 : 1;
      if (this.carried) this.carried.setPosition(nx, ny - 30 + (moving && !calm ? Math.sin(time / 90) * 2 : 0));

      // 손전등 시야
      this.dark.setPosition(nx, ny);

      // 끈끈이
      if (this.stickies.some((r) => r.contains(nx, ny))) this.slowUntil = time + 2000;

      // 경비 로봇
      for (const b of this.bots) {
        if (b.h.orbit) {
          const a = (time / 1000) * ((b.h.speed ?? 2) / b.h.orbit) + (b.h.phase ?? 0) * Math.PI * 2;
          b.obj.setPosition(b.h.x * T + Math.cos(a) * b.h.orbit * T, b.h.y * T + Math.sin(a) * b.h.orbit * T);
        } else {
          const span = (b.h.span ?? 3) * T;
          const startX = b.h.x * T;
          const dir = startX + span > W ? -1 : 1;
          const tri = triangle(((time / 1000) * (b.h.speed ?? 1.5) * T) / span / 2 + (b.h.phase ?? 0));
          b.obj.setPosition(startX + dir * tri * span, b.h.y * T);
        }
        // 진행 방향으로 짧은 전조등(보기용, 판정은 몸통만)
        const ang = Math.atan2(b.obj.y - b.py, b.obj.x - b.px);
        if (b.obj.x !== b.px || b.obj.y !== b.py) {
          b.cone.clear();
          b.cone.fillStyle(room.cone, room.coneAlpha);
          b.cone.slice(b.obj.x, b.obj.y, 44, ang - 0.45, ang + 0.45, false);
          b.cone.fillPath();
        }
        b.px = b.obj.x;
        b.py = b.obj.y;
        const d = PhaserMod.Math.Distance.Between(nx, ny, b.obj.x, b.obj.y);
        if (d < 26) return this.finish("caught");
        if (d < 40) this.nearMiss(time);
      }
      // 레이저(켜졌다 꺼짐, 켜지기 직전 깜빡임)
      for (const l of this.lasers) {
        const period = l.h.period ?? 1400;
        const ph = ((time + (l.h.phase ?? 0) * period) % period) / period;
        const on = ph < 0.45;
        l.g.setVisible(on);
        l.glow.setVisible(on);
        l.warn.setVisible(!on && ph > 0.85);
        const dist = l.h.vertical ? (ny < H - T ? Math.abs(nx - l.h.x * T) : 999) : Math.abs(ny - l.h.y * T);
        if (on && dist < 14) return this.finish("caught");
        // 막 꺼졌을 때 바로 옆에 있었으면 아슬!
        if (l.on && !on && dist < 34) this.nearMiss(time);
        l.on = on;
      }
      // 집기
      if (!this.carrying) {
        for (const p of this.pedestals) {
          if (p.taken) continue;
          if (PhaserMod.Math.Distance.Between(nx, ny, p.obj.x, p.obj.y) < 26) {
            p.taken = true;
            this.carrying = p.u;
            p.obj.setAlpha(0.3);
            this.carried = this.artFor(p.u, 34).setDepth(7).setPosition(nx, ny - 30);
            if (!calm) this.tweens.add({ targets: this.carried, scale: { from: this.carried.scale * 1.6, to: this.carried.scale }, duration: 220, ease: "Back.easeOut" });
            opts.sound.pickup();
            opts.onPick(p.u);
            break;
          }
        }
      }
      // 탈출
      if (this.carrying && !locked && ny > H - 26 && Math.abs(nx - MAP.entrance.x * T) < T * 0.8) this.finish("escaped");
    }

    private finish(outcome: "escaped" | "caught" | "timeout") {
      if (this.done) return;
      this.done = true;
      delete this.game.canvas.dataset.thief;
      const pedestal = this.carrying ? this.carrying.pedestal : null;
      const end = () => opts.onEnd(pedestal, outcome);
      if (outcome === "escaped") {
        const stamp = this.add
          .text(W / 2, H / 2, "탈출 성공!", { resolution: Z, fontFamily: FONT, fontSize: "40px", color: "#fde047", fontStyle: "900", stroke: "#33231f", strokeThickness: 8 })
          .setOrigin(0.5)
          .setAngle(-12)
          .setDepth(40);
        if (calm) return end();
        this.tweens.add({ targets: stamp, scale: { from: 2.6, to: 1 }, alpha: { from: 0, to: 1 }, duration: 260, ease: "Back.easeOut" });
        this.cameras.main.shake(120, 0.006);
        this.time.delayedCall(650, end);
        return;
      }
      opts.sound.caught();
      this.cameras.main.flash(300, 255, 40, 40);
      if (!calm) this.cameras.main.shake(250, 0.01);
      // 들고 있던 브랜드는 통통 튀며 제자리로
      const back = this.pedestals.find((p) => p.u === this.carrying);
      if (this.carried && back && !calm) {
        this.tweens.add({
          targets: this.carried,
          x: back.obj.x,
          y: back.obj.y - 8,
          duration: 600,
          ease: "Bounce.easeOut",
          onComplete: () => {
            this.carried?.destroy();
            back.obj.setAlpha(1);
          },
        });
        this.time.delayedCall(700, end);
        return;
      }
      end();
    }
  }

  const game = new PhaserMod.Game({
    type: PhaserMod.AUTO,
    parent,
    width: W * Z,
    height: H * Z,
    backgroundColor: room.bg,
    scale: { mode: PhaserMod.Scale.FIT, autoCenter: PhaserMod.Scale.CENTER_BOTH },
    scene: RaidScene,
    input: { activePointers: 2 },
    banner: false,
    audio: { noAudio: true },
  });
  return () => game.destroy(true);
}

function short(s: string) {
  const t = s.replace(/\s*\(.*?\)\s*/g, "").trim();
  return t.length > 6 ? t.slice(0, 6) + "…" : t;
}

function triangle(x: number) {
  const f = x - Math.floor(x);
  return f < 0.5 ? f * 2 : 2 - f * 2;
}
