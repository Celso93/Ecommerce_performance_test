import { BASE_URL, TAXA_CADASTRO, USUARIOS_LOGIN, USUARIOS_COMPRA } from './config.js';
import { gerarUsuario } from './helpers/dados.js';
import { cadastrarUsuario, realizarLogin } from './helpers/requests/auth.js';
import { metricasSetupCadastro, metricasSetupLogin } from './helpers/metricas.js';
import { cenarioCadastro } from './cenarios/cadastro.js';
import { cenarioLoginProduto } from './cenarios/loginProduto.js';
import { cenarioCompra } from './cenarios/compra.js';

export { cenarioCadastro, cenarioLoginProduto, cenarioCompra };

export const options = {
  scenarios: {
    cadastro: {
      executor: 'ramping-arrival-rate',
      exec: 'cenarioCadastro',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 10,
      maxVUs: 40,
      gracefulStop: '5s',
      stages: [
        { duration: '10s', target: TAXA_CADASTRO },
        { duration: '20s', target: TAXA_CADASTRO },
        { duration: '10s', target: 0 },
      ],
    },
    loginProduto: {
      executor: 'ramping-vus',
      exec: 'cenarioLoginProduto',
      startTime: '10s',
      startVUs: 0,
      gracefulRampDown: '5s',
      stages: [
        { duration: '5s', target: USUARIOS_LOGIN },
        { duration: '20s', target: USUARIOS_LOGIN },
        { duration: '5s', target: 0 },
      ],
    },
    compra: {
      executor: 'ramping-vus',
      exec: 'cenarioCompra',
      startTime: '10s',
      startVUs: 0,
      gracefulRampDown: '15s',
      stages: [
        { duration: '10s', target: USUARIOS_COMPRA },
        { duration: '30s', target: USUARIOS_COMPRA },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<400'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
    status_duration: ['p(95)<400'],
    cadastro_duration: ['p(95)<400'],
    login_duration: ['p(95)<400'],
    produto_duration: ['p(95)<400'],
    busca_duration: ['p(95)<400'],
    carrinho_duration: ['p(95)<400'],
    pedido_duration: ['p(95)<400'],
    status_errors: ['rate<0.01'],
    cadastro_errors: ['rate<0.01'],
    login_errors: ['rate<0.01'],
    produto_errors: ['rate<0.01'],
    busca_errors: ['rate<0.01'],
    carrinho_errors: ['rate<0.01'],
    pedido_errors: ['rate<0.01'],
  },
};

export function setup() {
  const usuarios = [];
  const total = USUARIOS_LOGIN + USUARIOS_COMPRA;

  for (let i = 0; i < total; i++) {
    const usuario = gerarUsuario('setup', i);
    cadastrarUsuario(BASE_URL, usuario, metricasSetupCadastro);
    const respostaLogin = realizarLogin(BASE_URL, usuario.email, usuario.password, metricasSetupLogin);
    usuario.token = respostaLogin.json('token');
    usuarios.push(usuario);
  }

  return { usuarios: usuarios };
}

export function teardown() {
  console.log('Teste finalizado.');
}
