import { type GameEvent, type GameId } from "../events/game-events.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";
import { progressionRecommendation, type PlayerWorldState, type ProgressionRecommendation } from "../progression/progression-rules.js";

export interface GamePolicy {
  profileRules: { allowSpeedrunnerWithCollects: boolean };
  initialArea: string;
  recommend(index: KnowledgeIndex, state: PlayerWorldState): ProgressionRecommendation | undefined;
  profileEvents(events: readonly GameEvent[]): readonly GameEvent[];
}

const mario: GamePolicy = {
  profileRules: { allowSpeedrunnerWithCollects: true },
  initialArea: "yoshis-island",
  recommend: progressionRecommendation,
  profileEvents: (events) => events,
};

const sonic: GamePolicy = {
  profileRules: { allowSpeedrunnerWithCollects: false },
  initialArea: "green-hill",
  profileEvents: (events) => events.map((event): GameEvent =>
    event.type === "game/telemetry/item_collected"
      ? { ...event, type: "game/telemetry/inventory_opened", data: { reason: "collect" } }
      : event),
  recommend(index, state) {
    const candidates = index.levels.filter((level) => level.area === state.currentArea &&
      !state.completedLevels.includes(level.id) &&
      level.prerequisites.every((id) => state.completedLevels.includes(id)));
    const level = candidates[0];
    if (!level) return undefined;
    const focus = state.profile === "completionist"
      ? "Explore o ato e colete anéis antes de avançar."
      : state.profile === "speedrunner"
        ? "Priorize alcançar o fim do ato pela rota que você já conhece."
        : "Avance com calma e mantenha anéis para proteção.";
    return {
      source: "progression-advisor", profile: state.profile,
      message: `Próximo objetivo: ${level.name}. ${focus}`,
      evidence: { wikiPage: `openwiki/${index.game}/levels/${level.id}.md` },
    };
  },
};

const policies: Record<GameId, GamePolicy> = { "super-mario-world": mario, "sonic-the-hedgehog": sonic };
export function isGameId(value: unknown): value is GameId {
  return typeof value === "string" && Object.hasOwn(policies, value);
}
export function gameIdOf(event: { gameId?: GameId }): GameId {
  return event.gameId ?? "super-mario-world";
}
export function gamePolicy(game: GameId): GamePolicy { return policies[game]; }
export function sessionKey(game: GameId, session: string): string { return JSON.stringify([game, session]); }
