# Testes de performance com k6: eCommerce API

Todo o código de performance está em `tests/performance`.

## 1. Subir a API

O setup da API é o do repositório original, descrito no [README da raiz](../../README.md). Resumo:

```bash
npm install
npm start
```

A API sobe em `http://localhost:3000`. Reinicie-a antes de cada execução: os dados ficam em memória e o estoque diminui a cada compra.

## 2. Instalar o k6

Guia oficial: https://grafana.com/docs/k6/latest/set-up/install-k6/

No Windows:

```powershell
winget install k6 --source winget
```

Confirme com `k6 version`.

## 3. Executar os testes

Com a API no ar, em outro terminal, na raiz do repositório:

```bash
k6 run tests/performance/teste-ecommerce.js
```

Variáveis de ambiente opcionais (valores padrão no exemplo):

```bash
k6 run -e BASE_URL=http://localhost:3000 tests/performance/teste-ecommerce.js
```

## 4. Relatório HTML no Windows

PowerShell, na raiz do repositório:

```powershell
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_EXPORT="relatorio.html"
k6 run tests/performance/teste-ecommerce.js
start relatorio.html
```

No `cmd`, troque as duas primeiras linhas por `set K6_WEB_DASHBOARD=true` e `set K6_WEB_DASHBOARD_EXPORT=relatorio.html`.

O arquivo `relatorio.html` é gerado ao final do teste (cerca de 3 minutos). Durante a execução, o painel ao vivo fica em http://localhost:5665.

Documentação: https://grafana.com/docs/k6/latest/results-output/web-dashboard/

## Cenários

Rodam em sequência, para isolar a análise de cada um.

| # | Cenário | Modelo | Carga | Fluxo |
|---|---|---|---|---|
| 1 | `cadastro` | Aberto (`ramping-arrival-rate`) | 1 min, até 5 cadastros/s | cadastro e login do novo usuário |
| 2 | `loginProduto` | Fechado (`ramping-vus`) | 15 usuários virtuais | login e consulta de produto |
| 3 | `compra` | Fechado (`ramping-vus`) | 10 usuários virtuais | status, login, busca por 5 s, carrinho e pedido |

## Conceitos aplicados

**Stages (rampup e rampdown)**
Etapas que sobem, mantêm e descem a carga ao longo do tempo.
Em `teste-ecommerce.js`, `options.scenarios.*.stages`. No cenário 1 variam a taxa de chegada; nos cenários 2 e 3, os VUs.

**Sleep (think time)**
Pausa que simula o tempo de um usuário real entre ações.
Em `cenarios/*.js`: `sleep(1)` entre as requisições dos cenários 2 e 3 e `sleep(0.2)` no cenário 1.

**Checks**
Validações da resposta (status, conteúdo, tempo). Não interrompem o teste, só contam como aprovadas ou reprovadas.
Em `cenarios/*.js`, apenas na etapa final de cada fluxo: cadastro (cenário 1), produto (cenário 2) e pedido (cenário 3). Todos conferem status e tempo menor que 400 ms; o do produto também confere o `id` devolvido.

**Thresholds**
Critérios de aprovação do teste. Se violados, o k6 termina com código de saída diferente de 0.
Em `teste-ecommerce.js`, `options.thresholds`: `http_req_duration` p(95) < 400 ms, `http_req_failed` < 5%, `checks` > 95% e, para cada métrica customizada, p(95) < 400 ms e erros < 1%.

**Geração dinâmica de dados únicos**
Dados novos a cada iteração, para não repetir e-mails já cadastrados.
Em `helpers/dados.js`, `gerarUsuario`: e-mail no formato `prefixo_numero_Date.now()@teste.com`. No cenário 1 o número vem de `exec.scenario.iterationInTest`.

**Reaproveitamento de dados entre requests**
O retorno de uma requisição alimenta a seguinte.
- Cenário 1: o e-mail devolvido no cadastro é usado no login.
- Cenário 2: o token gerado no setup vai no cabeçalho da consulta do produto.
- Cenário 3: o `id` do primeiro produto da busca vai para o carrinho; o token do setup autentica carrinho e pedido.

**Variáveis de ambiente**
Parâmetros passados na execução com `-e`, lidos por `__ENV`.
Em `config.js`: `BASE_URL`, `TAXA_CADASTRO`, `USUARIOS_LOGIN`, `USUARIOS_COMPRA` e `SENHA_PADRAO`, todas com valor padrão.

**Massa de dados com SharedArray**
Dados externos carregados uma única vez e compartilhados entre os VUs, sem duplicar memória.
Em `helpers/dados.js`: `fixtures/produtos.json` (consulta e busca de produtos) e `fixtures/clientes.json` (nomes dos cadastros).

**Função setup**
Roda uma vez antes dos cenários e repassa o retorno para eles em `data`.
Em `teste-ecommerce.js`: cadastra e faz login de 25 usuários (15 + 10), devolvendo os dados com os tokens para os cenários 2 e 3.

**Métricas customizadas**
Métricas próprias, além das nativas do k6. Cada uma tem `Trend` (duração), `Counter` (total) e `Rate` (erros).
Em `helpers/metricas.js`, uma por objetivo de cenário: `cadastro` (`POST /auth/register`), `produto` (`GET /products/:id`) e `pedido` (`POST /orders`).

**Modelo fechado**
O número de usuários simultâneos é fixo; uma nova iteração só começa quando a anterior termina. Se a API desacelera, a carga cai.
Cenários 2 e 3, executor `ramping-vus`.

**Modelo aberto**
A taxa de chegada é fixa, independente do tempo de resposta da API. Se ela desacelera, as requisições se acumulam.
Cenário 1, executor `ramping-arrival-rate`, com `preAllocatedVUs` e `maxVUs`.

**Modularização**
O arquivo principal só configura. Cenários ficam em `cenarios/`, requisições em `helpers/requests/` e métricas, dados e variáveis em arquivos próprios.

## Estrutura

```
tests/performance/
  teste-ecommerce.js    options, setup e teardown
  config.js             variáveis de ambiente
  cenarios/             cadastro.js, loginProduto.js, compra.js
  helpers/              metricas.js, dados.js e requests/
  fixtures/             produtos.json, clientes.json
```
