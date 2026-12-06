import http from 'k6/http';
import { registrarMetricas, metricasStatus } from '../metricas.js';

export function consultarStatus(baseUrl) {
  const resposta = http.get(`${baseUrl}/status`);
  registrarMetricas(metricasStatus, resposta, 200);
  return resposta;
}
