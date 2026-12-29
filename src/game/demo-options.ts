import { type GameId } from "../domain/events/game-events.js";
import { isGameId } from "../domain/games/game-policy.js";

export interface DemoOptions {
  game: GameId;
  fita: "casual" | "completionist" | "speedrunner";
  speed: number;
  engine: "podman" | "docker" | "external";
  observer: boolean;
}

export function parseDemoOptions(args: readonly string[]): DemoOptions {
  const values: Record<string, string> = {};
  for (const arg of args) {
    const match = /^(?:--)?(game|fita|speed|engine|observer)=(.+)$/.exec(arg);
    if (!match?.[1] || !match[2]) throw new Error(`opção inválida: ${arg}`);
    values[match[1]] = match[2];
  }
  const game = values["game"] ?? "super-mario-world";
  const fita = values["fita"] ?? "casual";
  const engine = values["engine"] ?? "podman";
  const speed = Number(values["speed"] ?? "1");
  const observer = values["observer"] ?? "true";
  if (!isGameId(game)) throw new Error("game inválido");
  if (fita !== "casual" && fita !== "completionist" && fita !== "speedrunner") throw new Error("fita inválida");
  if (engine !== "podman" && engine !== "docker" && engine !== "external") throw new Error("engine inválido");
  if (!Number.isFinite(speed) || speed < 0) throw new Error("speed deve ser finito e não negativo");
  if (observer !== "true" && observer !== "false") throw new Error("observer deve ser true ou false");
  return { game, fita, speed, engine, observer: observer === "true" };
}
