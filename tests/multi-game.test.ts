import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { parseFita, runPlaythrough } from "../src/game/playthrough-runner.js";
import { readFileSync } from "node:fs";

describe("multi-game pela seam do barramento", () => {
  it("Sonic recebe uma dica com evidência própria ao entrar em Green Hill", () => {
    const bus = new EventBusDouble();
    new ProgressionAdvisorService(bus, [loadKnowledge("super-mario-world"), loadKnowledge("sonic-the-hedgehog")]);
    const seen: GameEvent<"game/recommendations">[] = [];
    bus.subscribe(GAME_TOPIC.recommendations, (event) => seen.push(event));
    bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "s", ts: 0,
      type: GAME_TOPIC.areaEntered, data: { area: "green-hill" } } as GameEvent);
    expect(seen.at(-1)?.data.message).toContain("Green Hill Act 1");
    const path = seen.at(-1)?.data.evidence.wikiPage ?? "";
    expect(path).toContain("sonic-the-hedgehog/");
    expect(existsSync(path)).toBe(true);
  });
  it("coleta de anéis infere completionist sem inventário de Sonic", () => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    const profiles: GameEvent<"game/profile_changed">[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (event) => profiles.push(event));
    bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "rings", ts: 0,
      type: GAME_TOPIC.areaEntered, data: { area: "green-hill" } });
    for (let i = 1; i <= 4; i++) {
      bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "rings", ts: i,
        type: GAME_TOPIC.itemCollected, data: { item: "ring" } });
    }
    expect(profiles.at(-1)?.data.profile).toBe("completionist");
    expect(profiles.at(-1)?.gameId).toBe("sonic-the-hedgehog");
  });
  it("coleta explícita impede classificar exploração rápida como speedrunner", () => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    const seen: GameEvent<"game/profile_changed">[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (event) => seen.push(event));
    for (let i = 0; i < 4; i++) bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "fast-collect", ts: i,
      type: GAME_TOPIC.itemCollected, data: { item: "ring" } });
    bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "fast-collect", ts: 5,
      type: GAME_TOPIC.levelCompleted, data: { level: "green-hill-act-1", exit: "normal", durationMs: 30000 } });
    expect(seen.at(-1)?.data.profile).toBe("completionist");
  });
  it("preserva a precedência legada de velocidade em Mario mesmo com coletas", () => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    const seen: GameEvent<"game/profile_changed">[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (event) => seen.push(event));
    for (let i = 0; i < 4; i++) bus.publish({ sessionId: "mario-legacy", ts: i,
      type: GAME_TOPIC.inventoryOpened, data: { reason: "collect" } });
    bus.publish({ sessionId: "mario-legacy", ts: 5, type: GAME_TOPIC.levelCompleted,
      data: { level: "yoshis-island-1", exit: "normal", durationMs: 30000 } });
    expect(seen.at(-1)?.data.profile).toBe("speedrunner");
  });
  it("a fita preserva o gameId até as recomendações", async () => {
    const bus = new EventBusDouble();
    new ProgressionAdvisorService(bus, [loadKnowledge("super-mario-world"), loadKnowledge("sonic-the-hedgehog")]);
    const seen: GameEvent<"game/recommendations">[] = [];
    bus.subscribe(GAME_TOPIC.recommendations, (event) => seen.push(event));
    await runPlaythrough(parseFita(JSON.stringify({ gameId: "sonic-the-hedgehog", sessionId: "tape", entries: [
      { topic: GAME_TOPIC.areaEntered, data: { area: "green-hill" } },
    ] })), bus, { speed: 0 });
    expect(seen.at(-1)?.gameId).toBe("sonic-the-hedgehog");
    expect(seen.at(-1)?.data.message).toContain("Green Hill");
  });
  it("progride por pré-requisitos e encerra o recorte depois do ato 3", () => {
    const bus = new EventBusDouble();
    new ProgressionAdvisorService(bus, loadKnowledge("sonic-the-hedgehog"));
    const seen: GameEvent<"game/recommendations">[] = [];
    bus.subscribe(GAME_TOPIC.recommendations, (event) => seen.push(event));
    const base = { gameId: "sonic-the-hedgehog" as const, sessionId: "progress", ts: 0 };
    bus.publish({ ...base, type: GAME_TOPIC.areaEntered, data: { area: "green-hill" } });
    for (let act = 1; act <= 3; act++) {
      const before = seen.length;
      bus.publish({ ...base, ts: act, type: GAME_TOPIC.levelCompleted,
        data: { level: `green-hill-act-${act}`, exit: "normal", durationMs: 120000 } });
      if (act < 3) expect(seen.at(-1)?.data.message).toContain(`Act ${act + 1}`);
      else expect(seen.length).toBe(before);
    }
  });

  it("isola o mesmo sessionId entre Sonic e Mario", () => {
    const bus = new EventBusDouble();
    new ProgressionAdvisorService(bus, [loadKnowledge("super-mario-world"), loadKnowledge("sonic-the-hedgehog")]);
    new PlayerProfilerService(bus);
    const profiles: GameEvent<"game/profile_changed">[] = [];
    const recommendations: GameEvent<"game/recommendations">[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (event) => profiles.push(event));
    bus.subscribe(GAME_TOPIC.recommendations, (event) => recommendations.push(event));
    for (let i = 0; i < 3; i++) {
      bus.publish({ gameId: "sonic-the-hedgehog", sessionId: "shared", ts: i, type: GAME_TOPIC.areaEntered, data: { area: "green-hill" } });
      bus.publish({ sessionId: "shared", ts: i, type: GAME_TOPIC.areaEntered, data: { area: "yoshis-island" } });
    }
    expect(profiles).toHaveLength(0);
    expect(recommendations.some((event) => event.gameId === "super-mario-world" && event.data.message.includes("Iggy"))).toBe(true);
    expect(recommendations.some((event) => event.gameId === "sonic-the-hedgehog" && event.data.message.includes("Green Hill"))).toBe(true);
  });

  it.each(["casual", "completionist", "speedrunner"])("fita Sonic %s infere perfil e recomenda com evidência", async (profile) => {
    const bus = new EventBusDouble();
    new PlayerProfilerService(bus);
    new ProgressionAdvisorService(bus, loadKnowledge("sonic-the-hedgehog"));
    const profiles: GameEvent<"game/profile_changed">[] = [];
    const recommendations: GameEvent<"game/recommendations">[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (event) => profiles.push(event));
    bus.subscribe(GAME_TOPIC.recommendations, (event) => recommendations.push(event));
    const fita = parseFita(readFileSync(`src/game/fitas/sonic-the-hedgehog/${profile}.json`, "utf8"));
    await runPlaythrough(fita, bus, { speed: 0 });
    expect(profiles.at(-1)?.data.profile).toBe(profile);
    expect(recommendations.some((event) => event.data.profile === profile)).toBe(true);
    for (const event of recommendations) {
      expect(event.data.evidence.wikiPage).toContain("sonic-the-hedgehog");
      expect(existsSync(event.data.evidence.wikiPage)).toBe(true);
    }
  });
});
