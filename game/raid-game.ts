// 털이 미니게임(Phaser 3, 탑다운). 입구 → 받침대의 브랜드 집기 → 출구로 탈출.
// 들고 있으면 등급별로 느려지고, 경비 로봇·켜진 레이저에 닿으면 실패. 끈끈이는 2초 느려짐.
// 결과는 서버(/api/raid/end)가 시간·대상·보호막을 다시 검증한다.
import type Phaser from "phaser";
import { RARITY, type Rarity } from "@/lib/economy/constants";
import { MAP, PEDESTALS, type Hazard, type RaidLayout, type RaidTargetUnit } from "@/lib/economy/raid";

export interface RaidGameOptions {
  layout: RaidLayout;
  units: (RaidTargetUnit & { color: string; icon: string })[];
  onPick: (u: RaidTargetUnit) => void;
  onEnd: (pedestal: number | null, outcome: "escaped" | "caught" | "timeout") => void;
  onTick: (remainingMs: number, carrying: boolean, locked: boolean) => void;
  sound: { pickup(): void; caught(): void; step(): void };
}

const T = 56; // 한 칸 픽셀
const W = MAP.cols * T;
const H = MAP.rows * T;

export async function createRaidGame(parent: HTMLElement, opts: RaidGameOptions): Promise<() => void> {
  const PhaserMod = (await import("phaser")).default;

  class RaidScene extends PhaserMod.Scene {
    private player!: Phaser.GameObjects.Container;
    private carryIcon!: Phaser.GameObjects.Text;
    private keys!: Record<string, Phaser.Input.Keyboard.Key>;
    private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
    private joyBase!: Phaser.GameObjects.Arc;
    private joyKnob!: Phaser.GameObjects.Arc;
    private joyOrigin: Phaser.Math.Vector2 | null = null;
    private joyVec = new PhaserMod.Math.Vector2(0, 0);
    private bots: { h: Hazard; obj: Phaser.GameObjects.Container }[] = [];
    private lasers: { h: Hazard; g: Phaser.GameObjects.Rectangle; warn: Phaser.GameObjects.Rectangle }[] = [];
    private stickies: Phaser.Geom.Rectangle[] = [];
    private pedestals: { u: (typeof opts.units)[number]; obj: Phaser.GameObjects.Container; taken: boolean }[] = [];
    private carrying: (typeof opts.units)[number] | null = null;
    private slowUntil = 0;
    private started = -1;
    private done = false;
    private door!: Phaser.GameObjects.Rectangle;
    private lastStep = 0;

    constructor() {
      super("raid");
    }

    create() {
      // 바닥
      const floor = this.add.graphics();
      for (let y = 0; y < MAP.rows; y++)
        for (let x = 0; x < MAP.cols; x++) {
          floor.fillStyle((x + y) % 2 ? 0x3b3355 : 0x433a60, 1);
          floor.fillRect(x * T, y * T, T, T);
        }
      floor.lineStyle(4, 0x1b1630, 1).strokeRect(2, 2, W - 4, H - 4);
      // 출구
      const ex = MAP.entrance.x * T;
      this.add.rectangle(ex, H - 10, T * 1.4, 20, 0x22c55e, 0.55);
      this.add.text(ex, H - 10, "출구", { fontSize: "13px", color: "#fff", fontStyle: "bold" }).setOrigin(0.5);
      this.door = this.add.rectangle(ex, H - 10, T * 1.4, 20, 0xef4444, 0.9).setVisible(opts.layout.lockMs > 0);

      // 함정
      for (const h of opts.layout.hazards) this.addHazard(h);

      // 받침대
      opts.units.forEach((u) => {
        const p = PEDESTALS[u.pedestal];
        if (!p) return;
        const c = this.add.container(p.x * T, p.y * T);
        const ring = PhaserMod.Display.Color.HexStringToColor(RARITY[u.rarity].color).color;
        c.add(this.add.rectangle(0, 10, 44, 14, 0x1b1630, 0.8).setStrokeStyle(2, ring));
        c.add(this.add.circle(0, -4, 16, PhaserMod.Display.Color.HexStringToColor(u.color).color).setStrokeStyle(3, ring));
        c.add(this.add.text(0, -6, u.icon, { fontSize: "16px" }).setOrigin(0.5));
        c.add(this.add.text(0, 24, short(u.name), { fontSize: "10px", color: "#fff", fontStyle: "bold", backgroundColor: "#0008", padding: { x: 2, y: 0 } }).setOrigin(0.5, 0));
        if (u.rarity === "mythic" || u.rarity === "legendary") this.tweens.add({ targets: c, scale: 1.08, yoyo: true, repeat: -1, duration: 600 });
        this.pedestals.push({ u, obj: c, taken: false });
      });

      // 플레이어(도둑 너구리)
      this.player = this.add.container(MAP.entrance.x * T, MAP.entrance.y * T - 14);
      this.player.add(this.add.circle(0, 0, 13, 0xfde68a).setStrokeStyle(3, 0x1e1b2e));
      this.player.add(this.add.rectangle(0, -2, 22, 6, 0x1e1b2e));
      this.player.add(this.add.circle(-5, -2, 2, 0xffffff));
      this.player.add(this.add.circle(5, -2, 2, 0xffffff));
      this.carryIcon = this.add.text(0, -26, "", { fontSize: "18px" }).setOrigin(0.5);
      this.player.add(this.carryIcon);

      // 입력: 방향키·WASD + 가상 조이스틱
      const kb = this.input.keyboard;
      if (kb) {
        this.cursors = kb.createCursorKeys();
        this.keys = kb.addKeys("W,A,S,D") as Record<string, Phaser.Input.Keyboard.Key>;
      }
      this.joyBase = this.add.circle(0, 0, 38, 0xffffff, 0.15).setStrokeStyle(2, 0xffffff, 0.4).setVisible(false).setDepth(10);
      this.joyKnob = this.add.circle(0, 0, 18, 0xffffff, 0.5).setVisible(false).setDepth(11);
      this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
        this.joyOrigin = new PhaserMod.Math.Vector2(p.x, p.y);
        this.joyBase.setPosition(p.x, p.y).setVisible(true);
        this.joyKnob.setPosition(p.x, p.y).setVisible(true);
      });
      this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
        if (!this.joyOrigin || !p.isDown) return;
        const v = new PhaserMod.Math.Vector2(p.x - this.joyOrigin.x, p.y - this.joyOrigin.y);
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

    private addHazard(h: Hazard) {
      if (h.type === "guardBot") {
        const c = this.add.container(h.x * T, h.y * T);
        c.add(this.add.circle(0, 0, 15, 0x94a3b8).setStrokeStyle(3, 0x1e1b2e));
        c.add(this.add.rectangle(0, -2, 18, 5, 0xef4444));
        c.add(this.add.text(0, -26, "🤖", { fontSize: "14px" }).setOrigin(0.5));
        this.bots.push({ h, obj: c });
      } else if (h.type === "laser") {
        const g = h.vertical ? this.add.rectangle(h.x * T, H / 2 - T / 2, 6, H - T, 0xff1744) : this.add.rectangle(W / 2, h.y * T, W, 6, 0xff1744);
        const warn = h.vertical ? this.add.rectangle(h.x * T, H / 2 - T / 2, 2, H - T, 0xff1744, 0.35) : this.add.rectangle(W / 2, h.y * T, W, 2, 0xff1744, 0.35);
        this.lasers.push({ h, g, warn });
      } else if (h.type === "sticky") {
        this.add.rectangle(h.x * T + T / 2, h.y * T + T / 2, T - 6, T - 6, 0x65a30d, 0.65).setStrokeStyle(2, 0x365314);
        this.add.text(h.x * T + T / 2, h.y * T + T / 2, "끈끈", { fontSize: "11px", color: "#1a2e05" }).setOrigin(0.5);
        this.stickies.push(new PhaserMod.Geom.Rectangle(h.x * T + 3, h.y * T + 3, T - 6, T - 6));
      } else if (h.type === "alarm") {
        const a = this.add.text(h.x * T + T / 2, h.y * T + T / 2, "🚨", { fontSize: "22px" }).setOrigin(0.5);
        this.tweens.add({ targets: a, alpha: 0.3, yoyo: true, repeat: -1, duration: 300 });
      } else if (h.type === "lockDoor") {
        this.add.text(MAP.entrance.x * T + T, H - 12, "🔒", { fontSize: "16px" }).setOrigin(0.5);
      }
    }

    update(time: number, delta: number) {
      if (this.done) return;
      if (this.started < 0) this.started = time; // update 의 time 은 게임 루프 시계라 첫 프레임에서 시작 시각을 잡는다
      const elapsed = time - this.started;
      const remaining = opts.layout.timeLimitMs - elapsed;
      const locked = elapsed < opts.layout.lockMs;
      this.door.setVisible(locked);
      opts.onTick(remaining, !!this.carrying, locked);
      if (remaining <= 0) return this.finish("timeout");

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
      const nx = PhaserMod.Math.Clamp(this.player.x + v.x * speed * (delta / 1000), 14, W - 14);
      const ny = PhaserMod.Math.Clamp(this.player.y + v.y * speed * (delta / 1000), 14, H - 8);
      if ((nx !== this.player.x || ny !== this.player.y) && time - this.lastStep > 260) {
        this.lastStep = time;
        opts.sound.step();
      }
      this.player.setPosition(nx, ny);

      // 끈끈이
      if (this.stickies.some((r) => r.contains(nx, ny))) this.slowUntil = time + 2000;

      // 경비 로봇
      for (const b of this.bots) {
        if (b.h.orbit) {
          const a = (time / 1000) * ((b.h.speed ?? 2) / b.h.orbit) + (b.h.phase ?? 0) * Math.PI * 2;
          b.obj.setPosition(b.h.x * T + Math.cos(a) * b.h.orbit * T, b.h.y * T + Math.sin(a) * b.h.orbit * T);
          if (PhaserMod.Math.Distance.Between(nx, ny, b.obj.x, b.obj.y) < 26) return this.finish("caught");
          continue;
        }
        const span = (b.h.span ?? 3) * T;
        const startX = b.h.x * T;
        const dir = startX + span > W ? -1 : 1;
        const tri = triangle((time / 1000) * (b.h.speed ?? 1.5) * T / span / 2 + (b.h.phase ?? 0));
        b.obj.setPosition(startX + dir * tri * span, b.h.y * T);
        if (PhaserMod.Math.Distance.Between(nx, ny, b.obj.x, b.obj.y) < 26) return this.finish("caught");
      }
      // 레이저(켜졌다 꺼짐, 켜지기 직전 깜빡임)
      for (const l of this.lasers) {
        const ph = ((time + (l.h.phase ?? 0) * (l.h.period ?? 1400)) % (l.h.period ?? 1400)) / (l.h.period ?? 1400);
        const on = ph < 0.45;
        l.g.setVisible(on);
        l.warn.setVisible(!on && ph > 0.85);
        if (on) {
          const hit = l.h.vertical ? Math.abs(nx - l.h.x * T) < 14 && ny < H - T : Math.abs(ny - l.h.y * T) < 14;
          if (hit) return this.finish("caught");
        }
      }
      // 집기
      if (!this.carrying) {
        for (const p of this.pedestals) {
          if (p.taken) continue;
          if (PhaserMod.Math.Distance.Between(nx, ny, p.obj.x, p.obj.y) < 26) {
            p.taken = true;
            this.carrying = p.u;
            p.obj.setAlpha(0.25);
            this.carryIcon.setText(p.u.icon);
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
      if (outcome !== "escaped") {
        opts.sound.caught();
        this.cameras.main.flash(300, 255, 40, 40);
        this.cameras.main.shake(250, 0.01);
      }
      opts.onEnd(this.carrying ? this.carrying.pedestal : null, outcome);
    }
  }

  const game = new PhaserMod.Game({
    type: PhaserMod.AUTO,
    parent,
    width: W,
    height: H,
    backgroundColor: "#1b1630",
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
