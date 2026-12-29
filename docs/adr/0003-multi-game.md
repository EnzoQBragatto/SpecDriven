# ADR-0003 — Políticas de jogo com motor compartilhado

Status: aceito para este fork, conforme plano aprovado pelo usuário.

## Contexto
O índice já aceita um slug, mas o estado inicial, as mensagens e a evidência estão fixados em Mario. Duplicar os serviços para Sonic criaria dois motores com manutenção independente.

## Decisão
Introduzir GamePolicy para estado inicial, recomendação e adaptação de sinais. PlayerProfiler e ProgressionAdvisor permanecem únicos. Registro de jogos resolve política e wiki. Estado por par (gameId, sessionId). gameId ausente é Mario para preservar clientes antigos.

Sonic tem coleta explícita de anéis, atos lineares e nenhum inventário fictício. Regras numéricas de perfil permanecem num único inferProfile; a política transforma sinais específicos em telemetria normalizada interna.

## Consequências
Mario mantém sua regra existente; Sonic só implementa decisões de progressão próprias, não cópia do motor. Novos jogos precisam de política, wiki e fitas. O WorldAdvisor Python original não suporta Sonic nesta versão e deve ficar desligado em demos Sonic.
