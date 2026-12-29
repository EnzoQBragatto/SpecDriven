# Revisão da evolução multi-jogo

Revisão em dois eixos por agentes separados, conforme skill code-review do Matt Pocock: padrões e aderência à spec. Não é aprovação humana independente.

## Ticket 2 — compatibilidade
Padrões: sem achados. Spec: sem achados funcionais; ruído no lockfile identificado e removido antes do commit. Teste de ciclo de vida falhou antes da correção (1 inferência precoce), passou depois. CRLF reproduzia falha de carregamento da wiki na suíte original. Resultado: 37 testes.

## Ticket 3 — Sonic
Padrões identificou metadado de boss sem fonte e informação de autoria dentro da wiki. Correções: Claim com referência à rotina DLE_GHZ3; histórico da ingestão ficou somente no digest de fontes.

Spec identificou mudança indesejada da precedência de perfis Mario. Correção: opção allowSpeedrunnerWithCollects com valor legado para Mario e false para Sonic. Teste de regressão adicionado. Rechecagem dos dois eixos: sem achados remanescentes. Resultado: 47 testes.

## Ticket 4 — demo
Padrões identificou que a conexão TCP de readiness não tinha timeout individual para um host externo. Correção: timeout de socket limitado ao prazo global. Spec: sem achados na CLI e nas evidências MQTT.

Conferência adicional encontrou que o consumidor Python rejeitaria gameId no envelope novo. Corrigido com valor padrão Mario, preservação do campo na recomendação e descarte explícito de Sonic antes do retrieval. Não foi implementado um WorldAdvisor Sonic nem feita chamada paga ao OpenRouter.

## Limites conhecidos
QoS 1 permite reentrega; não há identificador de evento nem dedupe exatamente-uma-vez. Heurísticas de perfil são demonstrativas. A wiki é um recorte de três atos. O observador MQTTX é ferramenta auxiliar, desativável por observer=false; os serviços continuam usando MQTT real.
