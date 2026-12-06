import http from 'k6/http';

function montarCabecalhos(token) {
  return {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };
}

export function adicionarAoCarrinho(baseUrl, token, idProduto, quantidade) {
  const corpo = JSON.stringify({ productId: idProduto, quantity: quantidade });
  const resposta = http.post(`${baseUrl}/cart/items`, corpo, montarCabecalhos(token));
  return resposta;
}
