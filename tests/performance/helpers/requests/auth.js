import http from 'k6/http';

const cabecalhos = { headers: { 'Content-Type': 'application/json' } };

export function cadastrarUsuario(baseUrl, usuario) {
  const corpo = JSON.stringify({
    name: usuario.name,
    email: usuario.email,
    password: usuario.password,
  });
  const resposta = http.post(`${baseUrl}/auth/register`, corpo, cabecalhos);
  return resposta;
}

export function realizarLogin(baseUrl, email, senha) {
  const corpo = JSON.stringify({ email: email, password: senha });
  const resposta = http.post(`${baseUrl}/auth/login`, corpo, cabecalhos);
  return resposta;
}
