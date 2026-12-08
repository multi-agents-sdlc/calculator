/**
 * Histórico em memória dos cálculos bem-sucedidos de uma sessão.
 *
 * O histórico é estado mutável e restrito à instância: não é persistido,
 * não é partilhado entre sessões e não conhece nada do transporte (CLI/HTTP).
 */

/** Número máximo de entradas apresentadas por omissão no comando `history`. */
export const LIMITE_APRESENTACAO = 20;

/**
 * @typedef {object} EntradaHistorico
 * @property {number} indice Posição cronológica na sessão, a começar em 1.
 * @property {string} expressao Expressão tal como foi submetida pelo utilizador.
 * @property {string} resultado Texto exato devolvido no momento do cálculo.
 */

export class History {
  /** @type {EntradaHistorico[]} */
  #entradas = [];

  /**
   * Regista um cálculo bem-sucedido na posição cronológica seguinte.
   *
   * @param {string} expressao Expressão submetida pelo utilizador.
   * @param {string} resultado Resultado já formatado (não é recalculado depois).
   * @returns {EntradaHistorico} Entrada imutável criada.
   */
  adicionar(expressao, resultado) {
    if (typeof expressao !== 'string' || expressao.trim() === '') {
      throw new TypeError('A expressão registada tem de ser uma string não vazia.');
    }
    if (typeof resultado !== 'string' || resultado === '') {
      throw new TypeError('O resultado registado tem de ser uma string não vazia.');
    }

    /** @type {EntradaHistorico} */
    const entrada = Object.freeze({
      indice: this.#entradas.length + 1,
      expressao,
      resultado,
    });
    this.#entradas.push(entrada);
    return entrada;
  }

  /**
   * Número total de cálculos registados.
   * @returns {number}
   */
  total() {
    return this.#entradas.length;
  }

  /**
   * Cópia das entradas por ordem cronológica crescente.
   * @returns {EntradaHistorico[]}
   */
  entradas() {
    return this.#entradas.slice();
  }

  /**
   * Entradas mais recentes, por ordem cronológica crescente e com a
   * numeração original preservada.
   *
   * @param {number} [quantidade] Quantidade máxima a devolver.
   * @returns {EntradaHistorico[]}
   */
  listarUltimos(quantidade = LIMITE_APRESENTACAO) {
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      throw new RangeError('A quantidade a listar tem de ser um inteiro positivo.');
    }
    const inicio = Math.max(0, this.#entradas.length - quantidade);
    return this.#entradas.slice(inicio);
  }

  /**
   * Esvazia o histórico. Uma sessão nova recomeça sempre vazia e a
   * numeração volta a começar em 1.
   * @returns {void}
   */
  limpar() {
    this.#entradas.length = 0;
  }
}

export default History;
