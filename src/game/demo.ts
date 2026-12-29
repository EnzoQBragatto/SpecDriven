import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { MQTT_SERVER_OPTIONS } from "../infrastructure/mqtt/mqtt-config.js";
import { AppModule } from "../app.module.js";
import { EventBusService } from "../application/event-bus/event-bus.service.js";
import {
  startBroker,
  startMqttxObserver,
  stopMqttxObserver,
  waitForBroker,
} from "../infrastructure/mqtt/broker.js";
import { attachConsole } from "../presentation/console/console-ui.js";
import { readFileSync } from "node:fs";
import { type ChildProcess } from "node:child_process";
import { parseFita, runPlaythrough } from "./playthrough-runner.js";
import { parseDemoOptions } from "./demo-options.js";

async function demo(): Promise<void> {
  const { game, fita: fitaNome, speed, engine, observer: observe } = parseDemoOptions(process.argv.slice(2));
  const path = game === "super-mario-world" ? `./fitas/${fitaNome}.json` : `./fitas/${game}/${fitaNome}.json`;
  const fita = parseFita(readFileSync(new URL(path, import.meta.url), "utf8"));
  if (engine !== "external") startBroker(engine);
  await waitForBroker();

  const app = await NestFactory.createMicroservice(AppModule, {
    ...MQTT_SERVER_OPTIONS,
    logger: false,
  });
  await app.listen();

  const bus = app.get(EventBusService);
  attachConsole(bus, (line) => console.log(line));

  console.log(`▶ Game Copilot — ${game} — fita "${fitaNome}" (speed ${speed}x)\n`);
  let observer: ChildProcess | undefined;
  try {
    if (observe) observer = await startMqttxObserver();
    await runPlaythrough(fita, bus, { speed });
    await bus.drain();
  } finally {
    if (observer) await stopMqttxObserver(observer);
    await app.close();
  }
}

void demo().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
