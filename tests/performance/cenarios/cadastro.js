import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { BASE_URL } from '../config.js';
import { gerarUsuario } from '../helpers/dados.js';
import { cadastrarUsuario, realizarLogin } from '../helpers/requests/auth.js';
import { metricasCadastro, metricasLogin } from '../helpers/metricas.js';

export function cenarioCadastro() {
  const usuario = gerarUsuario('cadastro', exec.scenario.iterationInTest);

  const respostaCadastro = cadastrarUsuario(BASE_URL, usuario, metricasCadastro);
  check(respostaCadastro, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
  sleep(0.2);

  const emailCadastrado = respostaCadastro.json('user.email');
  const respostaLogin = realizarLogin(BASE_URL, emailCadastrado, usuario.password, metricasLogin);
  check(respostaLogin, {
    'login do novo usuário: status 200': (r) => r.status === 200,
    'login do novo usuário: tempo menor que 400ms': (r) => r.timings.duration < 400,
  });
}
