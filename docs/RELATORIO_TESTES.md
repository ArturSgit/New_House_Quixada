====================================================================================================

  (Run Starting)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Cypress:        16.4.0                                                                         │
  │ Browser:        Electron 150 (headless) (deprecated)                                           │
  │ Node Version:   v20.20.2 (/home/artur/.nvm/versions/node/v20.20.2/bin/node)                    │
  │ Specs:          8 found (01_autenticacao.cy.ts, 02_catalogo_busca.cy.ts, 03_favoritos.cy.ts, 0 │
  │                 4_chat_mensagens.cy.ts, 05_visitas.cy.ts, 06_proprietario.cy.ts, 07_admin.cy.t │
  │                 s, 08_avaliacoes_denuncias.cy.ts)                                              │
  │ Searched:       cypress/e2e/**/*.cy.{js,jsx,ts,tsx}                                            │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘

Warning: The Electron browser is deprecated as a test browser and will be removed in a future version of Cypress.

Switch to Chrome or another installed browser to avoid a breaking change when you upgrade.

Read more about supported browsers: https://on.cypress.io/launching-browsers


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  01_autenticacao.cy.ts                                                           (1 of 8)


  Autenticação
    ✓ CT-AUTH-01 | cadastro de estudante com dados válidos cria conta Em Análise (2061ms)
    ✓ CT-AUTH-02 | cadastro de proprietário com dados válidos cria conta Em Análise (1462ms)
    ✓ CT-AUTH-03 | cadastro com senha fraca exibe mensagem de validação (1075ms)
    ✓ CT-AUTH-04 | cadastro com e-mail já cadastrado exibe erro de conflito (1231ms)
    ✓ CT-AUTH-05 | login com credenciais válidas redireciona para home (839ms)
    ✓ CT-AUTH-06 | login com senha incorreta exibe mensagem genérica (RF003) (787ms)
    ✓ CT-AUTH-07 | login com e-mail não cadastrado exibe mensagem genérica (763ms)
    ✓ CT-AUTH-08 | rota protegida sem token redireciona para login (680ms)
    ✓ CT-AUTH-09 | rota de admin sem token ADMIN redireciona ou exibe acesso negado (667ms)
    ✓ CT-AUTH-10 | logout limpa sessão e redireciona para login (645ms)


  10 passing (10s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        10                                                                               │
  │ Passing:      10                                                                               │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     10 seconds                                                                       │
  │ Spec Ran:     01_autenticacao.cy.ts                                                            │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  02_catalogo_busca.cy.ts                                                         (2 of 8)


  Catálogo e Busca
    ✓ CT-CAT-01 | catálogo carrega e exibe ao menos um card de imóvel (591ms)
    ✓ CT-CAT-02 | filtro por preço máximo exibe apenas imóveis dentro do valor (623ms)
    ✓ CT-CAT-03 | filtro por campus UFC retorna imóveis com distância informada (688ms)
    ✓ CT-CAT-04 | filtro por faixa de distância Até 1 km com campus UECE envia parâmetro (756ms)
    ✓ CT-CAT-05 | filtro "Todos inclusos" marca contaInclusa=TODOS na requisição (600ms)
    ✓ CT-CAT-06 | filtro por tag "Casa Silenciosa" envia tags na requisição (603ms)
    ✓ CT-CAT-07 | busca sem resultados exibe mensagem de lista vazia (541ms)
    ✓ CT-CAT-08 | clicar em um card abre a página de detalhe do imóvel (1045ms)
    ✓ CT-CAT-09 | página de detalhe exibe fotos, endereço e mapa Leaflet (656ms)
    ✓ CT-CAT-10 | página de detalhe exibe seção de avaliações (610ms)


  10 passing (7s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        10                                                                               │
  │ Passing:      10                                                                               │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     6 seconds                                                                        │
  │ Spec Ran:     02_catalogo_busca.cy.ts                                                          │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  03_favoritos.cy.ts                                                              (3 of 8)


  Favoritos (RF013)
    ✓ CT-FAV-01 | favoritar um imóvel adiciona à lista de favoritos (1211ms)
    ✓ CT-FAV-02 | ícone de favorito fica destacado após favoritar (573ms)
    ✓ CT-FAV-03 | remover imóvel dos favoritos o tira da lista (556ms)
    ✓ CT-FAV-04 | página de favoritos sem login redireciona para /login (493ms)
    ✓ CT-FAV-05 | favoritos exibem foto, título e valor do imóvel (463ms)


  5 passing (3s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        5                                                                                │
  │ Passing:      5                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     3 seconds                                                                        │
  │ Spec Ran:     03_favoritos.cy.ts                                                               │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  04_chat_mensagens.cy.ts                                                         (4 of 8)


  Chat e Mensagens (RF014)
    ✓ CT-MSG-01 | estudante pode iniciar conversa com proprietário via detalhe do imóvel (1109ms)
    ✓ CT-MSG-02 | lista de conversas exibe nome do imóvel e última mensagem (506ms)
    ✓ CT-MSG-03 | abrir uma conversa carrega histórico de mensagens (563ms)
    ✓ CT-MSG-04 | campo de mensagem permite digitar texto após selecionar conversa (771ms)
    ✓ CT-MSG-05 | mensagem em branco não altera o histórico ao clicar Enviar (669ms)
    ✓ CT-MSG-06 | indicador de mensagens não lidas aparece na navbar quando count > 0 (519ms)
    ✓ CT-MSG-07 | proprietário visualiza suas conversas na central de mensagens (499ms)


  7 passing (5s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        7                                                                                │
  │ Passing:      7                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     4 seconds                                                                        │
  │ Spec Ran:     04_chat_mensagens.cy.ts                                                          │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  05_visitas.cy.ts                                                                (5 of 8)


  Visitas (RF015)
    Como Estudante
      ✓ CT-VIS-01 | solicitar visita presencial cria registro com status PENDENTE (1240ms)
      ✓ CT-VIS-02 | solicitar visita por vídeo envia tipo VIDEO (1055ms)
      ✓ CT-VIS-03 | botão de envio permanece desabilitado sem data e horário (572ms)
      ✓ CT-VIS-04 | lista de visitas do estudante mostra solicitações enviadas (663ms)
    Como Proprietário
      ✓ CT-VIS-05 | proprietário vê solicitações pendentes em sua lista de visitas (457ms)
      ✓ CT-VIS-06 | proprietário aceita visita e envia PATCH com status ACEITA (534ms)
      ✓ CT-VIS-07 | proprietário recusa visita e envia PATCH com status RECUSADA (543ms)


  7 passing (5s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        7                                                                                │
  │ Passing:      7                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     5 seconds                                                                        │
  │ Spec Ran:     05_visitas.cy.ts                                                                 │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  06_proprietario.cy.ts                                                           (6 of 8)


  Painel do Proprietário
    ✓ CT-PROP-01 | dashboard do proprietário lista seus quartos (611ms)
    ✓ CT-PROP-02 | cada quarto exibe título, valor e status (481ms)
    ✓ CT-PROP-03 | formulário de novo imóvel carrega com campos principais (757ms)
    ✓ CT-PROP-04 | submissão sem fotos obrigatórias exibe erro (RF007) (570ms)
    ✓ CT-PROP-05 | proprietário não verificado vê aviso no dashboard (444ms)
    ✓ CT-PROP-06 | proprietário visualiza KPIs de anúncios ativos e visitas pendentes (405ms)
    ✓ CT-PROP-07 | marcar quarto como "Alugado" envia PATCH com status ALUGADO (567ms)
    ✓ CT-PROP-08 | excluir um quarto envia DELETE após confirmação (552ms)


  8 passing (5s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        8                                                                                │
  │ Passing:      8                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     4 seconds                                                                        │
  │ Spec Ran:     06_proprietario.cy.ts                                                            │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  07_admin.cy.ts                                                                  (7 of 8)


  Painel Administrativo (RF022 / RF023 / RF024)
    ✓ CT-ADM-01 | painel exibe KPIs de cadastros, anúncios e denúncias (590ms)
    ✓ CT-ADM-02 | lista usuários pendentes de verificação e permite aprovar (628ms)
    ✓ CT-ADM-03 | permite recusar documento informando motivo (624ms)
    ✓ CT-ADM-04 | lista anúncios em análise e permite aprovar para catálogo (525ms)
    ✓ CT-ADM-05 | lista denúncias abertas e permite resolver com ação MANTER (606ms)


  5 passing (3s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        5                                                                                │
  │ Passing:      5                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     3 seconds                                                                        │
  │ Spec Ran:     07_admin.cy.ts                                                                   │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


────────────────────────────────────────────────────────────────────────────────────────────────────
                                                                                                    
  Running:  08_avaliacoes_denuncias.cy.ts                                                   (8 of 8)


  Avaliações e Denúncias (RF019 / RF020 / RF021)
    ✓ CT-REV-01 | usuário pode denunciar um anúncio pelo detalhe do imóvel (RF021) (1059ms)
    ✓ CT-REV-02 | estudante vê suas moradias encerradas e pode avaliar imóvel (RF019) (1148ms)
    ✓ CT-REV-03 | proprietário vê moradias encerradas e pode avaliar inquilino (RF020) (833ms)


  3 passing (3s)


  (Results)

  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Tests:        3                                                                                │
  │ Passing:      3                                                                                │
  │ Failing:      0                                                                                │
  │ Pending:      0                                                                                │
  │ Skipped:      0                                                                                │
  │ Screenshots:  0                                                                                │
  │ Video:        false                                                                            │
  │ Duration:     3 seconds                                                                        │
  │ Spec Ran:     08_avaliacoes_denuncias.cy.ts                                                    │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘


====================================================================================================

  (Run Finished)


       Spec                                              Tests  Passing  Failing  Pending  Skipped  
  ┌────────────────────────────────────────────────────────────────────────────────────────────────┐
  │ ✔  01_autenticacao.cy.ts                    00:10       10       10        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  02_catalogo_busca.cy.ts                  00:06       10       10        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  03_favoritos.cy.ts                       00:03        5        5        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  04_chat_mensagens.cy.ts                  00:04        7        7        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  05_visitas.cy.ts                         00:05        7        7        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  06_proprietario.cy.ts                    00:04        8        8        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  07_admin.cy.ts                           00:03        5        5        -        -        - │
  ├────────────────────────────────────────────────────────────────────────────────────────────────┤
  │ ✔  08_avaliacoes_denuncias.cy.ts            00:03        3        3        -        -        - │
  └────────────────────────────────────────────────────────────────────────────────────────────────┘
    ✔  All specs passed!                        00:41       55       55        -        -        -  
