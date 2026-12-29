# Digest de progressão — Sonic the Hedgehog (16 bits)

Fonte de validação consultada: [Sonic Retro s1disasm — LevelOrder](https://github.com/sonicretro/s1disasm/blob/AS/_inc/LevelOrder.asm). É um projeto comunitário de análise do jogo, não um manual oficial da Sega. O código da tabela foi lido para validar fatos; não foi copiado para o motor.

Fatos resumidos em palavras próprias: a progressão de Green Hill é ato 1, ato 2, ato 3, seguida de Marble Zone. A entrada de um ato 4 é marcada como não utilizada. A wiki recorta os três atos e não simula o jogo completo.

Proteção por anéis: a rotina HurtSonic em [Sonic ReactToItem.asm](https://github.com/sonicretro/s1disasm/blob/8fb2443cb65388f7db07bd476db2fae8114a2a78/_incObj/Sonic%20ReactToItem.asm) verifica escudo e anéis antes de decidir entre dano com perda dos anéis ou morte. A orientação de manter anéis é genérica; não cobre esmagamento, queda ou todas as causas de morte. Referência consultada: commit 8fb2443cb65388f7db07bd476db2fae8114a2a78. Nenhum código, asset ou áudio do jogo é distribuído neste projeto.

As orientações de exploração e rota conhecida são sugestões do copiloto, não fatos de detonado nem promessa de tempo competitivo. Coletas nas fitas são sintéticas; quatro eventos de coleta não significam completar todos os colecionáveis do jogo.

Boss do ato 3: [DynamicLevelEvents](https://github.com/sonicretro/s1disasm/blob/8fb2443cb65388f7db07bd476db2fae8114a2a78/_inc/DynamicLevelEvents.asm), rotina DLE_GHZ3, carrega BossGreenHill. Sustenta o metadado boss=true, sem acrescentar uma estratégia de combate não validada.

Adaptação da ingestão: as fontes de detonado inicialmente consultadas estavam bloqueadas. Foi usada a tabela de progressão e a rotina de dano como evidência técnica acessível, sem inventar que houve conversão de um detonado ou execução do OpenWiki.
