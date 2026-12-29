# Retrospectiva

- O problema de CRLF apareceu antes da evolução; os testes agora guardam esse caso, evitando alterar dezenas de páginas geradas só para fazer o parser funcionar.
- O tracker herdou o destino upstream no GitHub CLI. As quatro Issues abertas por engano lá foram fechadas; as Issues válidas e os PRs estão no fork. Operações seguintes usaram --repo explícito e o default local foi corrigido.
- Política com opções de inferência evita espalhar condicionais de jogo pelos serviços. A revisão pegou uma regressão que a suíte antiga não cobria.
- Docker já estava disponível; executar a mesma imagem EMQX evitou instalar outro engine. O runtime não foi trocado por um double.
- npm no PowerShell encaminha opções com comportamento diferente quando há prefixo --; os comandos documentados usam game=, fita= e speed=, aceitos pela CLI nos dois sistemas.
- Próxima melhoria de ambiente: ativar/rastrear a CI do fork e manter o teste de broker como etapa explícita, sem confundir testes com doubles e integração real.
