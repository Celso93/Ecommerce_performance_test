# Testes de performance com k6: E-commerce Performance Lab API

Projeto de testes de carga em k6 para a API de eCommerce (pasta raiz do repositório). Todo o código de performance fica em `tests/performance`.

## Como executar

1. Subir a API (na raiz do repositório): `npm install` e `npm start` (porta 3000).
2. Em outro terminal, também na raiz do repositório:

```bash
k6 run tests/performance/teste-ecommerce.js
```

Com variáveis de ambiente (todas opcionais):

```bash
k6 run -e BASE_URL=http://localhost:3000 -e TAXA_CADASTRO=5 -e USUARIOS_LOGIN=15 -e USUARIOS_COMPRA=10 tests/performance/teste-ecommerce.js
```

Para gerar o relatório HTML: `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=relatorio.html k6 run tests/performance/teste-ecommerce.js` (no PowerShell: `$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="relatorio.html"; k6 run ...`).

Observação: reinicie a API antes de cada execução. Os dados ficam em memória, e o estoque dos produtos diminui a cada compra.

## Cenários

Os três cenários rodam em sequência (`startTime`), para que a análise de cada um fique isolada. A duração total é de cerca de 3 minutos.

| # | Cenário | Modelo | Carga | Fluxo |
|---|---|---|---|---|
| 1 | `cadastro` | **Aberto** (`ramping-arrival-rate`) | 1 minuto: 10 s de subida até 5 cadastros/s, 40 s de platô, 10 s de descida | cadastro de usuário e login do novo usuário |
| 2 | `loginProduto` | **Fechado** (`ramping-vus`) | 15 usuários virtuais (subida de 5 s, platô de 20 s e descida de 5 s) | login e consulta de um produto já cadastrado |
| 3 | `compra` | **Fechado** (`ramping-vus`) | 10 usuários virtuais (subida de 10 s, platô de 30 s e descida de 10 s) | status, login, busca de produtos por 5 s, adicionar ao carrinho e finalizar a compra |

Na busca do cenário 3, "buscando produtos por 5 segundos" foi implementado como uma busca por segundo durante 5 segundos.

## Estrutura

```
tests/performance/
  teste-ecommerce.js          # arquivo principal: options (cenários e thresholds), setup e teardown
  config.js                   # variáveis de ambiente
  cenarios/
    cadastro.js               # cenário 1
    loginProduto.js           # cenário 2
    compra.js                 # cenário 3
  helpers/
    metricas.js               # métricas customizadas (uma por requisição)
    dados.js                  # SharedArray e geração de dados únicos
    requests/                 # uma função por requisição (status, auth, produtos, carrinho, pedidos)
  fixtures/
    produtos.json             # massa de dados: 20 produtos (id e termo de busca)
    clientes.json             # massa de dados: 20 nomes de clientes
```

## Onde cada conceito foi aplicado

| Conceito | Onde foi aplicado | Cenários |
|---|---|---|
| **Rampup e rampdown (stages)** | `teste-ecommerce.js`, em `options.scenarios.*.stages`. Cada cenário sobe, mantém e desce a carga. No modelo aberto os `stages` variam a taxa (`ramping-arrival-rate`); no fechado variam os VUs (`ramping-vus`). | 1, 2 e 3 |
| **Think time (sleep)** | `cenarios/*.js`: `sleep(1)` entre as requisições dos cenários 2 e 3 (e a cada busca) e um `sleep(0.2)` curto no cenário 1. No modelo aberto o ritmo vem da taxa de chegada, então o think time ali é opcional e foi mantido curto. | 1, 2 e 3 |
| **Checks** | `cenarios/*.js`: validam status esperado e tempo menor que 400 ms (o SLO do enunciado) apenas na etapa final de cada fluxo: cadastro (cenário 1), produto (cenário 2, que também confere se o `id` devolvido é o consultado) e pedido (cenário 3). | 1, 2 e 3 |
| **Thresholds** | `teste-ecommerce.js`, em `options.thresholds`. Há `http_req_duration` p(95)&lt;400 ms, `http_req_failed`, `checks` e, para as três métricas customizadas, a duração p(95)&lt;400 ms e a taxa de erro &lt;1%. | 1, 2 e 3 |
| **Geração dinâmica de dados únicos** | `helpers/dados.js`, função `gerarUsuario`: o e-mail é `prefixo_número_hora@teste.com`. No cenário 1 o número é `exec.scenario.iterationInTest` e a hora vem de `Date.now()`. No setup é o índice do usuário. | 1 (cadastro) e setup dos cenários 2 e 3 |
| **Reaproveitamento de dados de outra request** | Cenário 1: o e-mail devolvido pelo cadastro (`user.email`) é usado no login. Cenário 2: o token gerado no setup (login) vai no cabeçalho da consulta do produto. Cenário 3: o `id` do primeiro produto da busca é usado no carrinho, e o token do setup nas rotas autenticadas (carrinho e pedido). | 1, 2 e 3 |
| **Variáveis de ambiente** | `config.js`: `BASE_URL`, `TAXA_CADASTRO`, `USUARIOS_LOGIN`, `USUARIOS_COMPRA` e `SENHA_PADRAO`, todas lidas com `__ENV` e com valor padrão. | 1, 2 e 3 |
| **Massa de dados externa com SharedArray** | `helpers/dados.js` lê `fixtures/produtos.json` e `fixtures/clientes.json`. Produtos: consulta (cenário 2) e busca (cenário 3). Clientes: nome do cadastro (cenário 1 e setup). | 1, 2 e 3 |
| **Função setup** | `teste-ecommerce.js`, `setup()`: cadastra os 25 usuários dos cenários 2 e 3 (15 + 10), faz o login de cada um e retorna os usuários com os tokens. Os cenários 2 e 3 recebem esse retorno no parâmetro `data`. | 2 e 3 (o cenário 1 cria seus próprios usuários) |
| **Métricas customizadas** | `helpers/metricas.js`: uma métrica por objetivo de cenário, cada uma com `Trend` (duração), `Counter` (total) e `Rate` (erros). Cenário 1: `cadastro` (`POST /auth/register`, registrada em `cenarios/cadastro.js`). Cenário 2: `produto` (`GET /products/:id`, registrada em `helpers/requests/produtos.js`). Cenário 3: `pedido` (`POST /orders`, registrada em `helpers/requests/pedidos.js`). O registro é feito pela função `registrarMetricas`. As demais requisições (status, login, busca e carrinho) não têm métrica customizada. | 1, 2 e 3 |
| **Modelo fechado (VUs)** | `teste-ecommerce.js`: cenários `loginProduto` (15 VUs) e `compra` (10 VUs), executor `ramping-vus`. | 2 e 3 |
| **Modelo aberto (throughput)** | `teste-ecommerce.js`: cenário `cadastro`, executor `ramping-arrival-rate` (cadastros por segundo, com `preAllocatedVUs` e `maxVUs`). | 1 |
| **Modularização** | Arquivo principal só com a configuração; cenários em `cenarios/`; requisições em `helpers/requests/`; métricas, dados e variáveis em arquivos próprios. | 1, 2 e 3 |

### Setup e teardown

- **Setup:** gera os usuários e os tokens (uma vez, antes dos cenários).
- **Teardown:** exibe o aviso de que o teste terminou. A API não tem rota para excluir usuários, então os usuários criados (no setup e no cenário 1) permanecem em memória até a API ser reiniciada.
- O login que aparece no fluxo dos cenários 2 e 3 é uma requisição normal, sem métrica customizada. As rotas autenticadas usam o token gerado no setup.

## SLO e resultado esperado

SLO do enunciado: latência de até **400 ms**. Os thresholds e os checks validam esse valor.

Execução de referência (API local, k6 v1.4.0, carga padrão): **todos os thresholds passaram**, com 1382 requisições, 100% de checks aprovados e p(95) geral de 52 ms.

## Bônus: endpoints com lentidão e erros

A API tem comportamentos de degradação por taxa de requisições (`src/utils/performance.js`). Com a carga padrão a taxa fica abaixo dos limites, e por isso tudo passa. Aumentando a carga do cenário 3 (`-e USUARIOS_COMPRA=80`), dois endpoints saíram do SLO:

| Endpoint | Problema | Evidência na execução com 80 usuários |
|---|---|---|
| `GET /search/products` | Latência sobe para 2 s quando a taxa passa de 60 requisições/s (perfil `abrupt-latency`) | `http_req_duration` p(95) = 2 s (limite: 400 ms) |
| `POST /orders` | Erros 503 em cerca de 90% das chamadas quando a taxa passa de 10 requisições/s (perfil `abrupt-errors`) | `pedido_errors` = 88,85% (303 de 341 pedidos) |

Pela leitura do código, `GET /products` (latência gradual) e `GET /orders` (erros graduais) também têm degradação, mas não são exercitados por este teste.

Comando usado: `k6 run -e USUARIOS_COMPRA=80 tests/performance/teste-ecommerce.js` (terminou com código 99, ou seja, com thresholds violados, como esperado).
