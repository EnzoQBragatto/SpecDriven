import { describe, expect, it } from "vitest";
import { parseDemoOptions } from "../src/game/demo-options.js";

describe("opções públicas da demo", () => {
  it("preserva Mario padrão e seleciona Sonic sem usar caminho arbitrário", () => {
    expect(parseDemoOptions([]).game).toBe("super-mario-world");
    expect(parseDemoOptions(["--game=sonic-the-hedgehog", "--fita=completionist", "--speed=0", "--engine=docker"]))
      .toEqual({ game: "sonic-the-hedgehog", fita: "completionist", speed: 0, engine: "docker", observer: true });
  });
  it.each(["--game=unknown", "--fita=../file", "--speed=NaN", "--speed=-1", "--engine=sh", "--unknown=x"])("rejeita opção inválida %s", (arg) => {
    expect(() => parseDemoOptions([arg])).toThrow();
  });
});
