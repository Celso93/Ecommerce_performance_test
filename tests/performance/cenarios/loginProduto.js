import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { BASE_URL, USUARIOS_LOGIN } from '../config.js';
import { sortearProduto } from '../helpers/dados.js';
import { realizarLogin } from '../helpers/requests/auth.js';
import { consultarProduto } from '../helpers/requests/produtos.js';
import { metricasLogin } from '../helpers/metricas.js';

export function cenarioLoginProduto(data) {
  const usuario = data.usuarios[exec.scenario.iterationInTest % USUARIOS_LOGIN];

  const respostaLogin = realizarLogin(BASE_URL, usuario.email, usuario.password, metricasLogin);
  check(respostaLogin, {
    'login: status 200': (r) => r.status === 200,
    'login: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);

  const produto = sortearProduto();
  const respostaProduto = consultarProduto(BASE_URL, produto.id, usuario.token);
  check(respostaProduto, {
    'produto: status 200': (r) => r.status === 200,
    'produto: id igual ao consultado': (r) => r.json('id') === produto.id,
    'produto: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);
}
