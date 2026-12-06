import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { BASE_URL, USUARIOS_LOGIN, USUARIOS_COMPRA } from '../config.js';
import { sortearProduto } from '../helpers/dados.js';
import { consultarStatus } from '../helpers/requests/status.js';
import { realizarLogin } from '../helpers/requests/auth.js';
import { buscarProdutos } from '../helpers/requests/produtos.js';
import { adicionarAoCarrinho } from '../helpers/requests/carrinho.js';
import { finalizarCompra } from '../helpers/requests/pedidos.js';

export function cenarioCompra(data) {
  const posicao = exec.scenario.iterationInTest % USUARIOS_COMPRA;
  const usuario = data.usuarios[USUARIOS_LOGIN + posicao];

  consultarStatus(BASE_URL);
  sleep(1);

  realizarLogin(BASE_URL, usuario.email, usuario.password);
  sleep(1);

  let idProduto = null;
  const fimDaBusca = Date.now() + 5000;
  while (Date.now() < fimDaBusca) {
    const termo = sortearProduto().busca;
    const respostaBusca = buscarProdutos(BASE_URL, termo);
    if (respostaBusca.status === 200 && respostaBusca.json('items').length > 0) {
      idProduto = respostaBusca.json('items')[0].id;
    }
    sleep(1);
  }

  if (idProduto === null) {
    return;
  }

  adicionarAoCarrinho(BASE_URL, usuario.token, idProduto, 1);
  sleep(1);

  const respostaPedido = finalizarCompra(BASE_URL, usuario.token);
  check(respostaPedido, {
    'pedido: status 201': (r) => r.status === 201,
    'pedido: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);
}
