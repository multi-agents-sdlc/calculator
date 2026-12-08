import { criarEntradaHistorico } from './entrada-historico.js';

/**
 * Repositório em memória do histórico de cálculos da sessão ativa.
 *
 * Âmbito e invariantes:
 * - instanciado no arranque da sessão interativa e descartado no fim da mesma;
 * - sem escrita em disco, sem variáveis de ambiente e sem partilha entre
 *   processos: a única fonte de verdade é o estado interno da instância;
 * - apenas cálculos avaliados com sucesso chegam a `append`, pelo que os
 *   comandos da própria CLI (`history`, ajuda, …) nunca são registados;
 * - não conhece nem duplica a lógica de avaliação: recebe o resultado já
 *   formatado e devolve-o inalterado em leituras posteriores.
 */
export class HistoricoCalculos {
  /** @type {import('./entrada-historico.js').EntradaHistorico[]} */
  #entradas = [];

  /**
   * Regista um cálculo bem-sucedido na posição cronológica seguinte.
   *
   * @param {string} expressao expressão exatamente como o utilizador a submeteu
   * @param {string} resultado resultado já formatado, tal como foi apresentado
   * @returns {import('./entrada-historico.js').EntradaHistorico} entrada criada
   * @throws {TypeError} quando `expressao` ou `resultado` não são textos não vazios
   */
  append(expressao, resultado) {
    const entrada = criarEntradaHistorico({
      indice: this.#entradas.length + 1,
      expressao,
      resultado,
    });

    this.#entradas.push(entrada);

    return entrada;
  }

  /**
   * Lista as entradas mais recentes por ordem cronológica crescente.
   *
   * A numeração original de cada entrada é preservada, pelo que uma leitura
   * parcial devolve índices que podem não começar em 1.
   *
   * @param {number | null} [quantidade] número de entradas mais recentes a
   *   devolver; `null` (por omissão) devolve todas as entradas da sessão
   * @returns {import('./entrada-historico.js').EntradaHistorico[]} cópia da
   *   lista, para que o chamador não altere o estado interno
   * @throws {RangeError} quando `quantidade` não é um inteiro maior ou igual a zero
   */
  listarUltimos(quantidade = null) {
    if (quantidade === null) {
      return [...this.#entradas];
    }

    if (!Number.isInteger(quantidade) || quantidade < 0) {
      throw new RangeError(
        'A quantidade de entradas a listar tem de ser um inteiro maior ou igual a zero.',
      );
    }

    if (quantidade === 0) {
      return [];
    }

    return this.#entradas.slice(-quantidade);
  }

  /**
   * Número total de cálculos registados na sessão ativa.
   *
   * @returns {number}
   */
  total() {
    return this.#entradas.length;
  }

  /**
   * Esvazia o histórico da sessão e reinicia a numeração.
   *
   * @returns {void}
   */
  limpar() {
    this.#entradas = [];
  }
}

/**
 * Cria o repositório de histórico de uma sessão interativa.
 *
 * Cada sessão deve criar a sua própria instância: o histórico nunca é
 * partilhado entre sessões nem sobrevive ao fim do processo.
 *
 * @returns {HistoricoCalculos}
 */
export function criarHistoricoCalculos() {
  return new HistoricoCalculos();
}
