import http from 'k6/http';
import { registrarMetricas, metricasProduto, metricasBusca } from '../metricas.js';

export function consultarProduto(baseUrl, idProduto, token) {
  const parametros = { headers: { Authorization: `Bearer ${token}` } };
  const resposta = http.get(`${baseUrl}/products/${idProduto}`, parametros);
  registrarMetricas(metricasProduto, resposta, 200);
  return resposta;
}

export function buscarProdutos(baseUrl, termo) {
  const resposta = http.get(`${baseUrl}/search/products?q=${termo}&limit=5`);
  registrarMetricas(metricasBusca, resposta, 200);
  return resposta;
}
