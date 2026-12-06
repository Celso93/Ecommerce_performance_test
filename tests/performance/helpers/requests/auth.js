import http from 'k6/http';
import { registrarMetricas } from '../metricas.js';

const cabecalhos = { headers: { 'Content-Type': 'application/json' } };

export function cadastrarUsuario(baseUrl, usuario, metricas) {
  const corpo = JSON.stringify({
    name: usuario.name,
    email: usuario.email,
    password: usuario.password,
  });
  const resposta = http.post(`${baseUrl}/auth/register`, corpo, cabecalhos);
  registrarMetricas(metricas, resposta, 201);
  return resposta;
}

export function realizarLogin(baseUrl, email, senha, metricas) {
  const corpo = JSON.stringify({ email: email, password: senha });
  const resposta = http.post(`${baseUrl}/auth/login`, corpo, cabecalhos);
  registrarMetricas(metricas, resposta, 200);
  return resposta;
}
