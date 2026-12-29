import { Inject, Injectable } from "@nestjs/common";
import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../../domain/events/game-events.js";
import { EventBusService } from "../event-bus/event-bus.service.js";
import {
  inferProfile,
  observe,
  type ProfileResult,
} from "../../domain/profiler/infer-profile.js";
import { gameIdOf, gamePolicy, isGameId, sessionKey } from "../../domain/games/game-policy.js";

interface ProfileSnapshot {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

/**
 * Assina a telemetria no construtor, agrega os sinais da sessão e publica
 * `game/profile_changed` — na primeira inferência (após o bootstrap) e em
 * mudanças. As regras de inferência são puras (`domain/profiler`).
 */
@Injectable()
export class PlayerProfilerService {
  private readonly sessions = new Map<string, GameEvent[]>();
  private readonly inferred = new Map<string, ProfileSnapshot>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
  ) {
    this.bus.subscribe(GAME_TOPIC.areaEntered, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelStarted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelCompleted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.inventoryOpened, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.bossEngaged, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.itemCollected, (e) => this.onTelemetry(e));
  }

  onModuleInit(): void {
    // As assinaturas já são instaladas uma única vez no construtor.
  }

  private onTelemetry(event: GameEvent): void {
    const game = gameIdOf(event);
    if (!isGameId(game)) return;
    const key = sessionKey(game, event.sessionId);
    const state = this.sessions.get(key) ?? [];
    const next = observe(state, event);
    this.sessions.set(key, next);

    const policy = gamePolicy(game);
    const result: ProfileResult | undefined = inferProfile(policy.profileEvents(next), policy.profileRules);
    if (!result) return;

    const previous = this.inferred.get(key);
    if (previous?.profile === result.profile) return;

    const snapshot: ProfileSnapshot = {
      profile: result.profile,
      confidence: result.confidence,
      signals: result.signals,
    };
    this.inferred.set(key, snapshot);
    this.bus.publish({
      type: GAME_TOPIC.profileChanged,
      gameId: game,
      sessionId: event.sessionId,
      ts: event.ts,
      data: snapshot,
    });
  }
}
