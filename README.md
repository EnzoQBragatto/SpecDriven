# Game Copilot — Mario + Sonic

Evolução do [projeto de Thiago Poiani para a DIO](https://github.com/thpoiani/dio-spec-driven-development-hands-on), usando Spec-Driven Development para adicionar **Sonic the Hedgehog (1991)** sem duplicar o motor determinístico.

## Minha entrega

Segundo jogo: **Green Hill Zone, atos 1–3**, com wiki própria e fitas para `casual`, `completionist` e `speedrunner`. Super Mario World mantém as fitas e o comportamento legado. Node 22, NestJS/TypeScript e MQTT real com EMQX; nenhum double de barramento no runtime.

### Spec, tickets e PRs

Plano e fronteira foram aprovados pelo usuário antes de implementar. O ciclo usou as skills do [Matt Pocock](https://github.com/mattpocock/skills): entrevista e decisão → spec → tickets → TDD → revisão em dois eixos.

| Artefato | Link |
|---|---|
| Spec pública | [Issue #1](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/issues/1) · [cópia local](docs/specs/sonic.md) |
| Ticket 1: compatibilidade Windows/Nest | [Issue #2](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/issues/2) · [PR #5](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/pull/5) |
| Ticket 2: Sonic no mesmo motor | [Issue #3](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/issues/3) · [PR #6](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/pull/6) |
| Ticket 3: demo e entrega | [Issue #4](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/issues/4) · [PRs do fork](https://github.com/EnzoQBragatto/dio-spec-driven-development-hands-on/pulls?q=is%3Apr) |

Cada ticket tem branch, PR próprio e dependência nativa do anterior. Leia o [registro de revisão](docs/review.md), a [retrospectiva](docs/retro.md) e o [ADR-0003](docs/adr/0003-multi-game.md).

## Como executar

Requisitos: **Node 22+**, npm e **Podman + compose** ou **Docker + compose**. O broker local usa `emqx/emqx:5.8.8`, porta 1883 ligada apenas ao loopback. Nenhuma ROM, áudio ou asset do jogo é necessário ou distribuído.

```bash
npm install
npm run demo -- game=sonic-the-hedgehog fita=casual speed=0 engine=docker
npm run demo -- game=sonic-the-hedgehog fita=completionist speed=0 engine=docker
npm run demo -- game=sonic-the-hedgehog fita=speedrunner speed=0 engine=docker
```

Para Podman, troque por `engine=podman` (padrão). Para um broker já rodando, use `engine=external`; a URL vem de `MQTT_URL` e o padrão é `mqtt://127.0.0.1:1883`. A demo abre o observador MQTTX, espera a subscrição, publica a fita e fecha a aplicação. `observer=false` desliga somente a visualização MQTTX, mantendo o transporte MQTT.

`speed=0` elimina a espera entre eventos sem mudar os timestamps ou as durações dos atos usadas no cálculo do perfil. Outros valores finitos não negativos aceleram os delays. Jogo, fita e velocidade são validados antes de iniciar infraestrutura. Os comandos usam `game=...` sem prefixo para funcionar também no PowerShell com npm.

### Mario continua padrão

```bash
npm run demo -- fita=casual speed=0 engine=docker
npm run demo -- fita=completionist speed=0 engine=docker
npm run demo -- fita=speedrunner speed=0 engine=docker
```

Sem `game`, a CLI escolhe `super-mario-world`. Eventos legados sem `gameId` continuam pertencendo a Mario. O broker permanece ligado após a demo; encerre apenas este projeto com `docker compose down` ou `podman compose down`.

## Evidência de execução real

Os arquivos abaixo foram capturados do console durante execução pelo NestJS e pelo broker EMQX local. Não são saídas inventadas de testes com doubles. Caminhos absolutos da máquina nos logs de testes foram substituídos por `<workspace>`.

| Execução | Evidência |
|---|---|
| Sonic casual | [console](docs/evidencias/sonic-casual.txt) |
| Sonic completionist | [console](docs/evidencias/sonic-completionist.txt) |
| Sonic speedrunner | [console](docs/evidencias/sonic-speedrunner.txt) |
| MQTTX: envelopes e tópicos | [console MQTT](docs/evidencias/sonic-mqtt-observer.txt) |
| Mario casual | [console legado](docs/evidencias/mario-casual.txt) |

Trechos das saídas reais:

```text
[400ms] [progression-advisor] (perfil: completionist)
  Próximo objetivo: Green Hill Act 1. Explore o ato e colete anéis antes de avançar.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-act-1.md

[400ms] [progression-advisor] (perfil: speedrunner)
  Próximo objetivo: Green Hill Act 3. Priorize alcançar o fim do ato pela rota que você já conhece.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-act-3.md

[2200ms] [progression-advisor] (perfil: casual)
  A saída normal de forest-of-illusion-4 não progride — o caminho é a saída secreta, que leva a forest-secret-area.
  evidência: openwiki/super-mario-world/levels/forest-of-illusion-4.md
```

No início de cada sessão o perfil é casual. Após cinco eventos a inferência pode mudar o perfil; a recomendação seguinte reflete essa mudança. A fita não começa com o perfil desejado pré-forçado.

## O que é comum e o que muda

```text
Fita por jogo → eventos MQTT com gameId → serviços compartilhados
  PlayerProfiler → inferProfile (uma implementação, opções da política)
  ProgressionAdvisor → GamePolicy + KnowledgeIndex daquele jogo
  → game/recommendations → console com evidência da wiki
```

- **Comum:** envelope, tópicos, agregação, inferência numérica, dedupe de recomendações, transporte, runner e console.
- **GamePolicy:** área inicial, adaptação dos sinais e recomendação de progressão específica. Mario mantém gating/castelos; Sonic usa atos com pré-requisitos lineares.
- **Wiki:** o loader existente carrega [Mario](openwiki/super-mario-world/index.md) e [Sonic](openwiki/sonic-the-hedgehog/index.md). Não existe grafo paralelo hardcoded para Sonic.
- **Isolamento:** estado e dedupe por `(gameId, sessionId)`; IDs iguais nos dois jogos não se misturam.
- **Sonic:** `game/telemetry/item_collected` com `item: ring` representa exploração simulada. Não foi criado um inventário fictício nem secret exits de Mario em Sonic. A normalização interna do sinal não publica eventos de inventário.

### Perfis e decisões

Depois de cinco eventos: mediana de duração abaixo de 60 segundos e ausência de segredos sinalizam speedrunner; quatro eventos de coleta ou duas saídas alternativas sinalizam completionist; caso contrário, casual. A precedência legada de Mario é preservada. A política Sonic impede classificar como speedrunner quando há coleta explícita. Heurísticas são demonstrativas, não uma inferência validada com jogadores reais.

O motor só recomenda atos cujos pré-requisitos foram concluídos. Após Act 3, não inventa um próximo ato. A [wiki Sonic](openwiki/sonic-the-hedgehog/schema.md) é um recorte; o jogo real continua. Fontes e limites de ingestão estão no [digest](knowledge/sources/sonic-progress.md): fontes de detonado estavam bloqueadas e fatos foram validados com tabelas de progressão e rotinas do projeto Sonic Retro. Não se alega conversão de detonado nem geração pelo serviço OpenWiki.

## Testes e revisão

```bash
npm test
npm run typecheck
npm run check:wiki
```

**54 testes TypeScript passaram**, typecheck sem erros e **43 páginas de entidade** validadas. Logs: [testes](docs/evidencias/npm-test.txt), [tipos](docs/evidencias/typecheck.txt), [wiki](docs/evidencias/check-wiki.txt).

TDD incremental reproduziu CRLF, assinatura dupla, recomendação de Mario para Sonic, coleta não reconhecida e perda do gameId antes das respectivas correções. Os testes pela seam EventBusService verificam comportamento, não métodos privados. A revisão em agentes separados encontrou e corrigiu proveniência do boss, regressão na precedência Mario e timeout de readiness. [Detalhes](docs/review.md).

### WorldAdvisor Python opcional

Permanece limitado a **Mario**. Foi acrescentada compatibilidade com `gameId` no envelope, preservação no retorno e descarte de eventos Sonic antes do retrieval. **19 testes Python passaram** com fakes: [log](docs/evidencias/python-tests.txt). Nenhuma chamada paga a OpenRouter, MCP real ou LLM para Sonic foi executada.

```bash
cd agents/world-advisor
uv run pytest -q
```

Para configurar o agente opcional, consulte o [guia original](agents/world-advisor/README.md). Chaves ficam somente no `.env`, já ignorado. Não é necessário chave para as demos determinísticas.

## Fora do escopo e limitações

Jogo completo, emulação/captura, roteamento ótimo, WorldAdvisor Sonic, terceiro jogo, interface gráfica e persistência. MQTT QoS 1 admite reentrega: não há dedupe exatamente-uma-vez de telemetria. Os perfis não comprovam habilidade real. O npm audit da base reportou dependências vulneráveis; não foi aplicado upgrade forçado e potencialmente incompatível como parte desta feature.

Configuração e histórico originais: [README upstream preservado](README-UPSTREAM.md), [SCOPE](SCOPE.md), [ARCHITECTURE](ARCHITECTURE.md), [AGENTS](AGENTS.md). O registro específico deste fork prevalece sobre as restrições de gravação e de jogo do material original.
