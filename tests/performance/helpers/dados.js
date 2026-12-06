import { SharedArray } from 'k6/data';
import { SENHA_PADRAO } from '../config.js';

export const produtos = new SharedArray('produtos', () => {
  return JSON.parse(open('../fixtures/produtos.json'));
});

export const clientes = new SharedArray('clientes', () => {
  return JSON.parse(open('../fixtures/clientes.json'));
});

export function sortearProduto() {
  return produtos[Math.floor(Math.random() * produtos.length)];
}

export function gerarUsuario(prefixo, numero) {
  const cliente = clientes[numero % clientes.length];
  return {
    name: cliente.nome,
    email: `${prefixo}_${numero}_${Date.now()}@teste.com`,
    password: SENHA_PADRAO,
  };
}
