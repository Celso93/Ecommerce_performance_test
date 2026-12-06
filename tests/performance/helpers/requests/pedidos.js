import http from 'k6/http';
import { registrarMetricas, metricasPedido } from '../metricas.js';

export function finalizarCompra(baseUrl, token) {
  const parametros = { headers: { Authorization: `Bearer ${token}` } };
  const resposta = http.post(`${baseUrl}/orders`, null, parametros);
  registrarMetricas(metricasPedido, resposta, 201);
  return resposta;
}
