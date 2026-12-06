import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { BASE_URL, USUARIOS_LOGIN, USUARIOS_COMPRA } from '../config.js';
import { sortearProduto } from '../helpers/dados.js';
import { consultarStatus } from '../helpers/requests/status.js';
import { realizarLogin } from '../helpers/requests/auth.js';
import { buscarProdutos } from '../helpers/requests/produtos.js';
import { adicionarAoCarrinho } from '../helpers/requests/carrinho.js';
import { finalizarCompra } from '../helpers/requests/pedidos.js';
import { metricasLogin } from '../helpers/metricas.js';

export function cenarioCompra(data) {
  const posicao = exec.scenario.iterationInTest % USUARIOS_COMPRA;
  const usuario = data.usuarios[USUARIOS_LOGIN + posicao];

  const respostaStatus = consultarStatus(BASE_URL);
  check(respostaStatus, {
    'status: 200': (r) => r.status === 200,
    'status: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);

  const respostaLogin = realizarLogin(BASE_URL, usuario.email, usuario.password, metricasLogin);
  check(respostaLogin, {
    'login: status 200': (r) => r.status === 200,
    'login: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);

  let idProduto = null;
  const fimDaBusca = Date.now() + 5000;
  while (Date.now() < fimDaBusca) {
    const termo = sortearProduto().busca;
    const respostaBusca = buscarProdutos(BASE_URL, termo);
    check(respostaBusca, {
      'busca: status 200': (r) => r.status === 200,
      'busca: tempo menor que 400ms': (r) => r.timings.duration < 400,
    });
    if (respostaBusca.status === 200 && respostaBusca.json('items').length > 0) {
      idProduto = respostaBusca.json('items')[0].id;
    }
    sleep(1);
  }

  if (idProduto === null) {
    return;
  }

  const respostaCarrinho = adicionarAoCarrinho(BASE_URL, usuario.token, idProduto, 1);
  check(respostaCarrinho, {
    'carrinho: status 201': (r) => r.status === 201,
    'carrinho: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);

  const respostaPedido = finalizarCompra(BASE_URL, usuario.token);
  check(respostaPedido, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);
}
