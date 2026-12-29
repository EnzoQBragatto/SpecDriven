import { Inject, Injectable } from "@nestjs/common";
import {
  GAME_TOPIC,
  type PlayerProfile,
  type GameId,
} from "../../domain/events/game-events.js";
import { EventBusService } from "../event-bus/event-bus.service.js";
import {
  emptyWorldState,
  nextGoalArea,
  observeWorld,
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../../domain/progression/progression-rules.js";
import {
  KNOWLEDGE_INDEX,
  type KnowledgeIndex,
} from "../../domain/knowledge/knowledge-index.js";
import { gameIdOf, gamePolicy, isGameId, sessionKey } from "../../domain/games/game-policy.js";

/**
 * Assina a telemetria e o perfil, consulta o `KnowledgeIndex` (in-memory,
 * carregado no boot) e publica `game/recommendations` — no máximo 1
 * recomendação por gatilho, prioridade gating > power-up > objetivo.
 */
@Injectable()
export class ProgressionAdvisorService {
  private readonly states = new Map<string, PlayerWorldState>();
  private readonly lastMessage = new Map<string, string>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
    @Inject(KNOWLEDGE_INDEX) private readonly indexes: KnowledgeIndex | readonly KnowledgeIndex[],
  ) {
    this.bus.subscribe(GAME_TOPIC.areaEntered, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelStarted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelCompleted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.inventoryOpened, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.bossEngaged, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.profileChanged, (e) => this.onProfile(e));
  }

  private indexOf(game: GameId): KnowledgeIndex | undefined {
    const indexes = "game" in this.indexes ? [this.indexes] : this.indexes;
    return indexes.find((index) => index.game === game);
  }

  private stateOf(sessionId: string, game: GameId): PlayerWorldState {
    const key = sessionKey(game, sessionId);
    let state = this.states.get(key);
    if (state === undefined) {
      state = { ...emptyWorldState(sessionId, "casual"), currentArea: gamePolicy(game).initialArea };
      this.states.set(key, state);
    }
    return state;
  }

  private onTelemetry(event: {
    gameId?: GameId;
    sessionId: string;
    ts: number;
    type: string;
    data: {
      area?: string;
      level?: string;
      exit?: string;
      boss?: string;
      reason?: string;
    };
  }): void {
    const game = gameIdOf(event);
    if (!isGameId(game)) return;
    const index = this.indexOf(game);
    if (!index) return;
    const state = this.stateOf(event.sessionId, game);
    const next = observeWorld(state, {
      type: event.type,
      ts: event.ts,
      data: event.data,
    });
    this.states.set(sessionKey(game, event.sessionId), next);
    this.publishIfNew(
      next,
      gamePolicy(game).recommend(index, next),
      event.ts,
      game,
    );
  }

  private onProfile(event: {
    gameId?: GameId;
    sessionId: string;
    ts: number;
    data: { profile: PlayerProfile };
  }): void {
    const game = gameIdOf(event);
    if (!isGameId(game)) return;
    const index = this.indexOf(game);
    if (!index) return;
    const state = this.stateOf(event.sessionId, game);
    const updated: PlayerWorldState = { ...state, profile: event.data.profile };
    this.states.set(sessionKey(game, event.sessionId), updated);
    this.publishIfNew(
      updated,
      gamePolicy(game).recommend(index, updated),
      event.ts,
      game,
    );
  }

  private publishIfNew(
    state: PlayerWorldState,
    recommendation: ProgressionRecommendation | undefined,
    ts: number,
    game: GameId,
  ): void {
    if (recommendation === undefined) return;
    const key = `${recommendation.profile}:${recommendation.message}`;
    const session = sessionKey(game, state.sessionId);
    if (this.lastMessage.get(session) === key) return;
    this.lastMessage.set(session, key);
    this.bus.publish({
      type: GAME_TOPIC.recommendations,
      gameId: game,
      sessionId: state.sessionId,
      ts,
      data: {
        source: recommendation.source,
        profile: recommendation.profile,
        message: recommendation.message,
        evidence: recommendation.evidence,
      },
    });
  }
}

export { nextGoalArea };
