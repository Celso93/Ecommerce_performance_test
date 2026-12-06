import http from 'k6/http';

export function consultarStatus(baseUrl) {
  const resposta = http.get(`${baseUrl}/status`);
  return resposta;
}
