import { Trend, Counter, Rate } from 'k6/metrics';

export function criarMetricas(nome) {
  return {
    duracao: new Trend(`${nome}_duration`),
    total: new Counter(`${nome}_requests`),
    erros: new Rate(`${nome}_errors`),
  };
}

export function registrarMetricas(metricas, resposta, statusEsperado) {
  metricas.duracao.add(resposta.timings.duration);
  metricas.total.add(1);
  metricas.erros.add(resposta.status !== statusEsperado);
}

export const metricasStatus = criarMetricas('status');
export const metricasCadastro = criarMetricas('cadastro');
export const metricasLogin = criarMetricas('login');
export const metricasProduto = criarMetricas('produto');
export const metricasBusca = criarMetricas('busca');
export const metricasCarrinho = criarMetricas('carrinho');
export const metricasPedido = criarMetricas('pedido');

export const metricasSetupCadastro = criarMetricas('setup_cadastro');
export const metricasSetupLogin = criarMetricas('setup_login');
