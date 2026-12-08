/**
 * Entrada imutável do histórico de cálculos de uma sessão interativa.
 *
 * Uma entrada guarda:
 * - `indice`: posição cronológica da entrada na sessão ativa (a partir de 1);
 * - `expressao`: expressão exatamente como o utilizador a submeteu, sem
 *   normalização (espaços, maiúsculas e decimais preservados);
 * - `resultado`: o texto final já formatado e apresentado ao utilizador no
 *   momento do cálculo. Nunca é recalculado a partir de `expressao`.
 *
 * A ordem de inserção é garantida pela ordem do array mantido pelo
 * repositório e é coerente com `indice`, pelo que não é duplicada na entidade.
 *
 * @typedef {Readonly<{
 *   indice: number,
 *   expressao: string,
 *   resultado: string,
 * }>} EntradaHistorico
 */

/**
 * Valida que um valor é um texto não vazio, preservando o conteúdo original.
 *
 * @param {unknown} valor valor a validar
 * @param {string} campo nome do campo, usado na mensagem de erro
 * @returns {string} o próprio texto, sem normalização
 */
function exigirTextoNaoVazio(valor, campo) {
  if (typeof valor !== 'string') {
    throw new TypeError(`O campo "${campo}" tem de ser um texto.`);
  }
  if (valor.trim() === '') {
    throw new TypeError(`O campo "${campo}" não pode estar vazio.`);
  }
  return valor;
}

/**
 * Cria uma entrada de histórico validada e imutável.
 *
 * @param {{ indice: number, expressao: string, resultado: string }} dados
 * @returns {EntradaHistorico}
 * @throws {RangeError} quando `indice` não é um inteiro positivo
 * @throws {TypeError} quando `expressao` ou `resultado` não são textos não vazios
 */
export function criarEntradaHistorico({ indice, expressao, resultado } = {}) {
  if (!Number.isInteger(indice) || indice < 1) {
    throw new RangeError('O índice da entrada de histórico tem de ser um inteiro positivo.');
  }

  return Object.freeze({
    indice,
    expressao: exigirTextoNaoVazio(expressao, 'expressao'),
    resultado: exigirTextoNaoVazio(resultado, 'resultado'),
  });
}
