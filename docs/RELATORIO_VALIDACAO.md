# Relatório de Validação com Usuários — NewHouse Quixadá

Documento de consolidação da **validação prática** do sistema **NewHouse Quixadá** em ambiente publicado na AWS EC2 (`http://18.119.248.184:3000`), realizada com **15 participantes** entre estudantes universitários de Quixadá, proprietários de imóveis e avaliadores do módulo administrativo.

---

## 1. Público Participante

A validação contou com **15 respondentes** distribuídos entre todas as instituições de ensino superior de Quixadá, proprietários locais e perfil administrativo:

| Perfil / Vínculo | Quantidade | Percentual |
|---|---|---|
| **Estudante — UFC (Campus Quixadá)** | 5 | 33,3% |
| **Estudante — UECE (FECLESC)** | 4 | 26,7% |
| **Estudante — IFCE (Campus Quixadá)** | 1 | 6,7% |
| **Estudante — Unicatólica** | 1 | 6,7% |
| **Proprietário de imóvel (Quixadá)** | 2 | 13,3% |
| **Administrador (UFC – Campus Quixadá)** | 2 | 13,3% |
| **Total** | **15** | **100%** |

> **Destaques da amostragem:** participação de estudantes das quatro instituições (**UFC, UECE/FECLESC, IFCE e Unicatólica**), além de **2 proprietários de casas em Quixadá** e **2 testes completos no fluxo de Administração** (`/admin`).

---

## 2. Questionário Utilizado na Validação

> 🔗 **Formulário aplicado (Google Forms):** [Acessar Formulário de Validação](https://docs.google.com/forms/d/e/1FAIpQLSctvwBxy55Fd8HlOeB_-cxeAydzUF2WyO_O6asV36CeLrvQ9w/viewform?usp=dialog)

Foram aplicadas **11 perguntas objetivas de única escolha** via formulário eletrônico após o uso da plataforma publicada:

1. **Qual perfil você utilizou durante o teste?**
2. **Qual é o seu vínculo em Quixadá?**
3. **O processo de cadastro e login foi:**
4. **Os filtros de busca (preço, contas inclusas, campus e distância) ajudaram a encontrar imóveis?**
5. **A página do imóvel (fotos, especificações e mapa) passa clareza sobre a moradia?**
6. **Como você avalia as funções de contato (Favoritos, Chat interno e Agendamento de visita)?**
7. **A verificação de documentos, denúncias e avaliações traz mais segurança contra golpes?**
8. **(Se testou como Proprietário) Cadastrar e gerenciar anúncios (Disponível/Alugado) foi:**
9. **A navegação pelo celular ou computador foi fluida e rápida?**
10. **Comparado a buscar moradia em grupos de WhatsApp/redes sociais, o sistema é:**
11. **Você usaria ou recomendaria a plataforma para encontrar moradia em Quixadá?**

---

## 3. Resultados Consolidados

### 3.1 Cadastro, Login e Segurança (RF001–RF003, RNF001)

| Pergunta | Resposta | Qtd. | % |
|---|---|---|---|
| **3. Processo de cadastro e login** | Muito fácil | 12 | 80,0% |
| | Fácil | 3 | 20,0% |
| **7. Segurança contra golpes (verificação, denúncias e avaliações)** | Sim, muita segurança | 14 | 93,3% |
| | Um pouco | 1 | 6,7% |

### 3.2 Busca, Filtros e Clareza do Anúncio (RF006–RF012)

| Pergunta | Resposta | Qtd. | % |
|---|---|---|---|
| **4. Filtros de busca (preço, contas, campus e distância)** | Sim, totalmente | 14 | 93,3% |
| | Parcialmente | 1 | 6,7% |
| **5. Clareza da página do imóvel (fotos, especificações e mapa)** | Sim, muita clareza | 15 | 100,0% |

### 3.3 Contato, Gestão de Anúncios e Desempenho (RF008, RF009, RF013–RF015, RNF002, RNF003)

| Pergunta | Resposta | Qtd. | % |
|---|---|---|---|
| **6. Funções de contato (Favoritos, Chat e Visitas)** | Muito úteis e fáceis de usar | 11 | 73,3% |
| | Úteis, mas podem melhorar | 4 | 26,7% |
| **8. Cadastrar e gerenciar anúncios (fluxo de proprietário)** | Fácil e prático | 10 | 66,7% |
| | Não testei como proprietário | 4 | 26,7% |
| | Em branco *(não respondida)* | 1 | 6,7% |
| **9. Fluidez e velocidade no celular/computador** | Sim, muito rápida | 11 | 73,3% |
| | Aceitável | 4 | 26,7% |

### 3.4 Aceitação Geral e Comparação com Redes Sociais (RN001, RN002)

| Pergunta | Resposta | Qtd. | % |
|---|---|---|---|
| **10. Comparado a grupos de WhatsApp/redes sociais** | Muito melhor | 15 | 100,0% |
| **11. Usaria ou recomendaria a plataforma** | Com certeza sim | 14 | 93,3% |
| | Talvez | 1 | 6,7% |

---

## 4. Análise dos Resultados

1. **Aprovação unânime em clareza e proposta de valor:** **100% (15/15)** dos participantes afirmaram que a página do imóvel traz muita clareza e que o sistema é **muito melhor** do que buscar moradia em grupos de WhatsApp ou redes sociais.
2. **Facilidade de entrada e segurança percebida:** **100%** consideraram o cadastro e login *muito fácil* (80%) ou *fácil* (20%), e **93,3%** relataram que os mecanismos de verificação de documentos, denúncias e avaliações trazem *muita segurança* contra golpes.
3. **Validação pelos proprietários e administração:** entre os **10 respondentes** que avaliaram o gerenciamento de anúncios (incluindo proprietários reais de casas em Quixadá), **100% (10/10)** classificaram o cadastro e o controle `Disponível/Alugado` como **fácil e prático**. Os testes do painel administrativo (`/admin`) também obtiveram avaliação máxima em todas as métricas.
4. **Oportunidades de melhoria identificadas:** **26,7% (4/15)** apontaram que as funções de contato (Favoritos/Chat/Visitas) podem melhorar e que a fluidez foi *aceitável* (reflexo natural da instância de baixo custo `t3.micro` e de refinamentos de UX no fluxo de contato), servindo como base para evoluções futuras.
