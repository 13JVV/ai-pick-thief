import { afterEach, expect, it, vi } from "vitest";
import { koreanFont } from "./og-font";

afterEach(() => vi.unstubAllGlobals());

it("Google Fonts 를 못 쓰면 함께 배포한 글꼴로 넘어간다", async () => {
  for (const fail of [() => Promise.reject(new Error("끊김")), () => Promise.resolve(new Response("", { status: 503 })), () => Promise.resolve(new Response("빈 응답"))]) {
    vi.stubGlobal("fetch", vi.fn(fail));
    const font = Buffer.from((await koreanFont("도둑")) as Buffer);
    expect(font.subarray(0, 4).toString("latin1")).toBe("wOFF");
  }
});
