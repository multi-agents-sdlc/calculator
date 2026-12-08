/**
 * Sessão de cálculo: mantém o estado entre tentativas para que um erro de
 * validação não obrigue o utilizador a reiniciar a aplicação.
 * Partilhável por CLI, API e UI — a redação das mensagens vem sempre do catálogo.
 */

import { evaluate } from "./calculator.js";

/**
 * @typedef {import("./calculator.js").CalculationOutcome} CalculationOutcome
 * @typedef {import("./calculator.js").CalculationInput} CalculationInput
 */

/**
 * @typedef {Object} HistoryEntry
 * @property {unknown} left
 * @property {unknown} operator
 * @property {unknown} right
 * @property {number | null} result
 * @property {string | null} errorCode
 */

export class CalculatorSession {
  /** @type {HistoryEntry[]} */
  #history = [];

  /** @type {{ code: string, message: string } | null} */
  #lastError = null;

  /**
   * Submete um cálculo. Nunca lança: erros de validação voltam como
   * `{ ok: false, error }` e a sessão continua utilizável.
   * @param {unknown} left
   * @param {unknown} operator
   * @param {unknown} right
   * @returns {CalculationOutcome}
   */
  submit(left, operator, right) {
    const outcome = evaluate({ left, operator, right });

    if (outcome.ok) {
      this.#lastError = null;
      this.#history.push({
        left,
        operator,
        right,
        result: outcome.result,
        errorCode: null,
      });

      return outcome;
    }

    this.#lastError = outcome.error;
    this.#history.push({
      left,
      operator,
      right,
      result: null,
      errorCode: outcome.error.code,
    });

    return outcome;
  }

  /** Último erro apresentado (ou `null` se a última tentativa foi bem-sucedida). */
  get lastError() {
    return this.#lastError;
  }

  /** Histórico de tentativas, incluindo as falhadas. */
  get history() {
    return this.#history.map((entry) => ({ ...entry }));
  }

  /** Número de tentativas submetidas nesta sessão. */
  get attempts() {
    return this.#history.length;
  }

  /** Limpa o histórico e o último erro, mantendo a sessão aberta. */
  reset() {
    this.#history = [];
    this.#lastError = null;
  }
}
