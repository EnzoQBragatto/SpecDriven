import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { connect } from "node:net";
import { createRequire } from "node:module";
import { MQTT_URL } from "./mqtt-config.js";

const brokerUrl = new URL(MQTT_URL);
const BROKER_HOST = brokerUrl.hostname;
const BROKER_PORT = Number(brokerUrl.port || "1883");

/** Sobe a mesma imagem EMQX por compose com o engine explicitamente escolhido. */
export function startBroker(engine: "podman" | "docker" = "podman"): void {
  const result = spawnSync(engine, ["compose", "up", "-d"], {
    stdio: "inherit",
  });
  if (result.error) {
    throw new Error(`não foi possível iniciar o broker: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `${engine} compose up falhou com o código ${String(result.status)}`,
    );
  }
}

/** Espera a porta MQTT aceitar conexões antes de publicar. */
export async function waitForBroker(timeoutMs = 15_000): Promise<void> {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    const pronta = await new Promise<boolean>((resolve) => {
      const socket = connect({ host: BROKER_HOST, port: BROKER_PORT });
      socket.setTimeout(Math.max(1, Math.min(500, limite - Date.now())));
      socket.once("timeout", () => {
        socket.destroy();
        resolve(false);
      });
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("error", () => {
        socket.destroy();
        resolve(false);
      });
    });
    if (pronta) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`broker MQTT não ficou pronto em ${timeoutMs}ms`);
}

/**
 * Abre o MQTTX CLI como observador de `game/#` — o "barramento visível" da
 * demo. O entrypoint vem do devDependency `mqttx-cli` e roda pelo Node atual.
 *
 * O CLI é lento para iniciar (~7s nesta máquina), então só retornamos depois
 * que ele confirmar `Subscribed to game/#`. Sem isso a fita seria publicada
 * antes da subscrição e o observador não veria nenhum evento.
 */
export async function startMqttxObserver(
  timeoutMs = 20_000,
): Promise<ChildProcess> {
  const observer = spawn(
    process.execPath,
    [createRequire(import.meta.url).resolve("mqttx-cli/bin/index.js"), "sub", "-t", "game/#", "-q", "1", "-h", BROKER_HOST, "-p", String(BROKER_PORT)],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  observer.stdout?.on("data", (chunk: Buffer) => {
    process.stdout.write(chunk);
  });
  observer.stderr?.on("data", (chunk: Buffer) => {
    process.stderr.write(chunk);
  });
  observer.on("error", (error) => {
    console.error(
      `[demo] MQTTX indisponível (instale mqttx-cli): ${error.message}`,
    );
  });

  return await new Promise<ChildProcess>((resolve) => {
    let texto = "";
    let pronto = false;
    const concluir = (): void => {
      if (pronto) return;
      pronto = true;
      clearTimeout(timer);
      observer.stderr?.off("data", acompanhar);
      resolve(observer);
    };
    const acompanhar = (chunk: Buffer): void => {
      texto += chunk.toString();
      if (/Subscribed to game\/#/.test(texto)) concluir();
    };
    const timer = setTimeout(() => {
      console.error("[demo] MQTTX não confirmou a subscrição a tempo");
      concluir();
    }, timeoutMs);

    observer.stderr?.on("data", acompanhar);
  });
}

/** Encerra o observador com graceful shutdown antes de fechar a app. */
export async function stopMqttxObserver(observer: ChildProcess): Promise<void> {
  if (observer.exitCode !== null || observer.signalCode !== null) return;
  observer.kill("SIGINT");
  await Promise.race([
    once(observer, "exit"),
    new Promise((resolve) => setTimeout(resolve, 1_000)),
  ]);
}
