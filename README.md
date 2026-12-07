# Auditoria de Front-end — SauceDemo com Lighthouse

![CI](https://github.com/DiogenesHenicka/saucedemo-lighthouse/actions/workflows/lighthouse.yml/badge.svg)

Projeto de portfólio de **QA** que audita o [SauceDemo](https://www.saucedemo.com) com o **Google Lighthouse**,
medindo **performance, acessibilidade, boas práticas e SEO** de cada tela da loja, inclusive as telas que só
aparecem depois do login (vitrine, carrinho e checkout).

Os outros projetos do meu portfólio:
- [saucedemo-playwright-pytest](https://github.com/DiogenesHenicka/saucedemo-playwright-pytest): Playwright + pytest
- [saucedemo-robot-framework](https://github.com/DiogenesHenicka/saucedemo-robot-framework): Robot Framework + SeleniumLibrary
- [saucedemo-cypress](https://github.com/DiogenesHenicka/saucedemo-cypress): Cypress + JavaScript
- [saucedemo-selenium-java](https://github.com/DiogenesHenicka/saucedemo-selenium-java): Selenium 4 + Java + JUnit 5
- [quickpizza-k6](https://github.com/DiogenesHenicka/quickpizza-k6): testes de carga com k6

> Teste funcional responde **"funciona?"**. Teste de carga responde **"aguenta?"**.
> Auditoria Lighthouse responde **"a experiência de quem usa é boa: rápida, estável e acessível?"**.

## 🎬 Demonstração

[▶️ Vídeo (36 s)](docs/videos/demo-lh04-carrinho.mp4): cenário **LH-04**. O robô entra na loja, coloca 2 produtos no
carrinho, o Lighthouse audita a tela do carrinho e o resultado é comparado com as metas.
Gerado com `node scripts/gravar-demo.js <saida.mp4> <caminho do ffmpeg>`.

## 🎯 Objetivo

- **Telas autenticadas**: o Puppeteer faz login e monta o estado (carrinho, dados do checkout) **pela interface**,
  usando **Page Objects**, e só então o Lighthouse audita a tela.
- **Metas de aprovação**: cada categoria tem uma nota mínima em `data/metas.json`. Se cair abaixo, o teste reprova
  e lista as auditorias que derrubaram a nota.
- **Data-driven**: as telas auditadas ficam em `data/cenarios.json`. Para incluir uma tela nova, basta uma linha a mais.
- **Desktop e celular**: no celular, o Lighthouse emula um Moto G Power com 4G lento.
- **User flow**: além do carregamento, mede a experiência **durante os cliques** (login e adicionar ao carrinho).
- **Prova de detecção**: compara o `standard_user` com o `performance_glitch_user` (lentidão proposital do
  SauceDemo) para garantir que a auditoria **enxerga** uma página lenta.
- **Evidências**: relatório HTML completo do Lighthouse para cada tela, resumo geral em `relatorios/index.html`
  e print da tela salvo automaticamente quando um teste falha.
- **Tags** `@smoke` e `@regression`, **CI** no GitHub Actions e testes executados **um por vez**
  (auditorias em paralelo disputam CPU e distorcem as notas).
- **Uso responsável**: cada tela é auditada **uma vez** por execução. Nada de carga no site, que não é nosso.

## 🧰 Tecnologias

| Ferramenta | Uso |
|---|---|
| Lighthouse 13 | Auditoria de performance, acessibilidade, boas práticas e SEO |
| Puppeteer (puppeteer-core) | Controla o Chrome: login e preparo de estado antes da auditoria |
| Node.js 22+ (`node:test`) | Executor dos testes, sem dependências extras; relatório JUnit |
| Google Chrome | Navegador auditado (o instalado na máquina ou no runner) |
| GitHub Actions | Integração contínua |

## 🧪 Cenários

| ID | Tela | O que é auditado | Tag |
|---|---|---|---|
| LH-01 | Login | Tela de login no desktop | smoke |
| LH-02 | Vitrine | Lista de produtos logado como `standard_user` | smoke |
| LH-03 | Detalhe do produto | Página da mochila (`id=4`) | regression |
| LH-04 | Carrinho | Carrinho com 2 itens | regression |
| LH-05 | Checkout 1 | Formulário de dados do cliente | regression |
| LH-06 | Checkout 2 | Resumo do pedido | regression |
| LH-07 | Pedido concluído | Tela de confirmação | regression |
| LH-08 | Login (celular) | Login com emulação de celular e 4G lento | regression |
| LH-09 | Vitrine (celular) | Vitrine com emulação de celular | regression |
| LH-10 | Vitrine | `performance_glitch_user` x `standard_user`: o lento precisa perder ≥ 20 pontos e ter ≥ 1 s a mais de bloqueio | regression |
| LH-11 | Fluxo | Login → vitrine → adicionar 2 produtos, gravado como *user flow*: resposta aos cliques (INP) ≤ 200 ms e sem saltos de layout (CLS ≤ 0,1) | regression |

### Metas (nota mínima de 0 a 100)

| Categoria | Geral | Exceções |
|---|---|---|
| Performance | 85 | LH-08: 80 (4G lento) · LH-09: 60 (salto de layout intermitente, achado 2) |
| Acessibilidade | 95 | — |
| Boas práticas | 90 | LH-09: 85 (imagens distorcidas, achado 2) |
| SEO | 60 | — o site bloqueia a indexação de propósito (achado 1) |

As metas foram calibradas a partir de uma medição de referência (`npm run calibrar`), com folga para a variação
entre a minha máquina e o runner do CI. As exceções existem para que um **bug já registrado** não deixe o CI
vermelho para sempre, mas a meta continua alta o bastante para pegar uma **piora** além dele.

## 🚀 Como rodar

Requisitos: Node.js 22 ou mais novo e Google Chrome instalado.

```bash
npm install
npm test                  # todos os cenários (~5 min)
npm run test:smoke        # só @smoke (LH-01 e LH-02)
npm run test:regression   # só @regression
```

Variáveis opcionais: `BASE_URL` (outro ambiente), `CHROME_PATH` (outro Chrome) e `TAG` (o mesmo que `--tag`).

Depois da execução, abra **`relatorios/index.html`**:

![Resumo das auditorias](docs/img/resumo.png)

### No GitHub Actions

- **A cada push e pull request**: todos os cenários.
- **Manual** (*Actions → Auditoria Lighthouse → Run workflow*): escolha `todos`, `smoke` ou `regression`.
- As notas aparecem no **resumo da execução**; os relatórios HTML ficam em **Artifacts → relatorios-lighthouse**
  e, se algo falhar, os prints ficam em **evidencias-falha**.

## 📁 Estrutura do projeto

```
├── .github/workflows/lighthouse.yml   # pipeline de CI
├── docs/                              # prints e vídeo de demonstração
├── data/
│   ├── cenarios.json                  # telas auditadas (data-driven)
│   ├── metas.json                     # notas mínimas por categoria e exceções justificadas
│   ├── usuarios.json                  # usuários públicos de demonstração do SauceDemo
│   └── checkout.json                  # produtos e dados do cliente usados no preparo
├── pages/                             # Page Objects (seletores data-test, sem esperas fixas)
│   ├── BasePage.js
│   ├── LoginPage.js
│   ├── InventoryPage.js
│   ├── CartPage.js
│   └── CheckoutPage.js
├── lib/
│   ├── config.js                      # URL alvo, leitura da massa de dados e metas
│   ├── navegador.js                   # abre o Chrome via Puppeteer (perfil sem gerenciador de senhas)
│   ├── preparo.js                     # deixa a tela no estado certo (logado, com carrinho...)
│   ├── auditoria.js                   # roda o Lighthouse, salva relatório e evidência
│   └── verificacao.js                 # compara notas x metas e monta a mensagem de falha
├── scripts/
│   ├── executar.js                    # roda os testes (com filtro de tag) e gera o resumo
│   ├── resumo.js                      # gera relatorios/index.html
│   ├── gravar-demo.js                 # grava o vídeo de demonstração (LH-04)
│   └── calibrar-metas.js              # medição de referência para ajustar as metas
└── tests/
    ├── paginas.test.js                # LH-01 a LH-09
    ├── usuario-lento.test.js          # LH-10
    └── fluxo.test.js                  # LH-11
```

## 🐞 Achados

**1. O site bloqueia a indexação nos buscadores (SEO 63–66).**
Todas as páginas têm `<meta name="robots" content="noindex">`. Para um site de demonstração isso é **intencional**,
então a meta de SEO foi fixada em 60. Numa loja real, seria um defeito grave: a loja não apareceria no Google.

**2. A vitrine no celular tem fotos achatadas e pode "pular" em conexões lentas (LH-09).**
- **Fotos distorcidas (sempre, em qualquer ambiente):** no celular o CSS força largura 100% e altura 100% na
  imagem, então as fotos 2:3 (em pé) aparecem em ~1,3:1 (ex.: 342 × 260 px). O Lighthouse reprova "proporção de
  imagem" tanto local quanto no CI. No desktop a vitrine mostra a proporção certa.
- **Salto de layout (CLS até ~0,73):** as imagens não têm altura reservada. Quando chegam depois do texto (internet
  lenta, primeira visita), a descrição do produto desce ~240 px. Com rede lenta real o salto ocorre depois do texto
  aparecer (CLS 0,44–0,73). Na auditoria padrão (cache já aquecido pelo login, lentidão só simulada) o salto
  acontece antes da primeira pintura da tela e só às vezes: localmente a nota de performance ficou em 75–77, no CI
  em 100. Por isso a meta do LH-09 é 60, que tolera as duas situações.

![Relatório do Lighthouse da vitrine no celular](docs/img/relatorio-lh09-celular.png)

*Uma execução local em que o salto foi capturado (performance 77, CLS 0,727). No CI a mesma tela costuma tirar 100.*

**3. Links diretos para as páginas internas respondem "404".**
Abrir direto `https://www.saucedemo.com/inventory.html` (ou carrinho, checkout...) faz o servidor responder
**HTTP 404** e redirecionar para `/?/inventory.html`, de onde o JavaScript monta a tela certa. A pessoa vê a página,
mas o navegador registra o erro no console (derruba Boas práticas) e buscadores e monitores enxergam a página como
"não encontrada". O Lighthouse avisa no topo dos relatórios dessas telas.

**4. Aviso de política de permissões em todas as telas.**
O JavaScript da aplicação usa o evento `unload`, que o Chrome já bloqueia (*Permissions policy violation: unload is
not allowed*). Hoje não quebra nada, mas é um código que deixa de funcionar e impede a página de usar o cache de
voltar/avançar do navegador.

**5. O `performance_glitch_user` trava a vitrine por ~2,5 s (LH-10).**
Mesma tela, mesmo computador: com o `standard_user` a nota de performance é **100** e o tempo de bloqueio é **0 ms**.
Com o `performance_glitch_user`, a nota cai para **56** e a página fica **2.450 ms travada** (sem responder a
cliques). A lentidão é proposital no SauceDemo e o teste LH-10 garante que a auditoria a detecta.

## 🧠 Lição de automação: o balão de senha que "engolia" cliques

Ao gravar o vídeo, o clique em *Add to cart* passou a não fazer nada quando acontecia mais de ~1 s depois do login.
A investigação mostrou que, a partir desse momento, a página continuava visível e com foco, mas **não recebia mais
nenhum evento** de mouse ou teclado. A senha pública do SauceDemo (`secret_sauce`) consta em listas de vazamento, e o
gerenciador de senhas do Chrome abre um balão que captura a entrada.

Os testes passavam porque o clique acontecia **antes** do balão aparecer, ou seja, era uma instabilidade esperando
para acontecer. A correção (`lib/navegador.js`) abre o Chrome com um perfil temporário em que o gerenciador de senhas
está desligado, e o clique passa a funcionar em qualquer momento.

## 📊 Resultado de referência (desktop, a partir do Brasil)

| Tela | Performance | Acessibilidade | Boas práticas | SEO |
|---|---|---|---|---|
| Login | 99 | 100 | 96 | 63 |
| Vitrine, carrinho, checkout (5 telas) | 100 | 100 | 96 | 66 |
| Detalhe do produto | 100 | 100 | 92 | 66 |
| Login (celular) | 93 | 100 | 96 | 63 |
| Vitrine (celular) | **75–100** (varia; ver achado 2) | 100 | 92 | 66 |
| Fluxo login → carrinho | INP **33 ms** · CLS **0,000** | 100 | — | — |
