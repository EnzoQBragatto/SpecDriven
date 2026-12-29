# Spec — segundo jogo: Sonic the Hedgehog (1991)

## Problem Statement
O copiloto possui regras e caminhos de evidência fixados em Mario. Quem joga Sonic precisa de recomendações próprias sem uma cópia dos serviços, do perfilador ou do transporte.

## Solution
Adicionar uma política de jogo e uma wiki de Green Hill (atos 1–3), usando o mesmo pipeline NestJS/MQTT e perfis. A seleção explícita do jogo na demo preserva Mario como padrão.

## User Stories
1. Como jogador de Mario, quero manter as fitas antigas funcionando.
2. Como jogador de Sonic, quero recomendações dos três atos de Green Hill.
3. Como jogador casual, quero uma orientação de progressão sem segredos inventados.
4. Como completionist, quero uma orientação sobre exploração/coleta compatível com Sonic.
5. Como speedrunner, quero priorizar o próximo ato.
6. Como operador, quero selecionar jogo e fita pela linha de comando.
7. Como operador, quero evidências que apontem para a wiki do jogo selecionado.
8. Como mantenedor, quero sessões do mesmo ID em jogos diferentes isoladas.
9. Como mantenedor, quero um teste por comportamento e regressão de Mario.
10. Como aluno, quero spec, tickets, PRs e logs de execução verificáveis no fork.

## Implementation Decisions
- gameId opcional no envelope; ausência significa super-mario-world por compatibilidade. Valores desconhecidos são rejeitados na entrada de fitas.
- Registro de políticas por jogo: regras de progressão específicas, estado inicial e adaptação dos sinais. Uma inferência de perfil, uma agregação de estado e os mesmos serviços/barramento.
- Sonic usa item_collected com item=ring como sinal de exploração. Quatro eventos de coleta sinalizam completionist; mediana inferior a 60 segundos sem exploração sinaliza speedrunner; após cinco eventos, casual é o padrão. Esses thresholds são heurísticas da demo, não avaliação real do jogador.
- Coleta é telemetria simulada, não abertura de inventário de Sonic. Não criar saídas secretas fictícias nos atos.
- Wiki: uma área e três atos, com pré-requisitos lineares. Não recomendar atos bloqueados; ao concluir o ato 3, encerrar o recorte sem inventar próxima zona.
- MQTT é o único transporte de runtime. Docker pode executar a mesma imagem EMQX quando Podman não estiver disponível; nenhum broker em memória.
- Correção de CRLF no leitor/validador e remoção da assinatura duplicada do perfilador fazem parte do preparo compatível.
- WorldAdvisor Python continua limitado a Mario; extensão para Sonic é non-goal e sua execução não será alegada.

## Testing Decisions
Usar a seam EventBusService para observar perfis e recomendações, sem testar métodos privados. Testar CRLF, ciclo de vida sem dupla contagem, progressão Sonic, três perfis, evidência existente, isolamento e regressão. Executar testes, typecheck, check:wiki e demos com MQTT real.

## Out of Scope
Jogo completo, captura/emulação, ROMs, áudio, assets, LLM no motor, agente Python para Sonic, precisão competitiva dos perfis, persistência e identificação exatamente-uma-vez de eventos MQTT.

## Further Notes
O usuário aprovou Sonic/Green Hill e depois gameId, política compartilhada e os três tickets. Divisão: preparo compatível → Sonic vertical → demo e entrega. Não se atribui ao usuário decisões não discutidas; detalhes de implementação são propostas técnicas do agente.
