/**
 * Sessão da calculadora: mantém o histórico da conversa entre a pessoa
 * utilizadora e a aplicação, sem nunca terminar a execução por causa de um
 * erro de validação.
 *
 * Depois de um erro, a sessão continua utilizável e o erro anterior é
 * limpo assim que um cálculo válido é executado.
 */

import { calculate } from './calculator.js';

export class CalculatorSession {
  #history = [];

  #lastError = null;

  /**
   * Valida e executa um cálculo dentro da sessão.
   *
   * @param {unknown} left
   * @param {unknown} operator
   * @param {unknown} right
   * @returns {{ ok: true, value: number } | { ok: false, error: { code: string, message: string } }}
   */
  calculate(left, operator, right) {
    const outcome = calculate(left, operator, right);

    if (outcome.ok) {
      this.#history.push({ left, operator, right, value: outcome.value });
      this.#lastError = null;
    } else {
      this.#lastError = outcome.error;
    }

    return outcome;
  }

  /** Último erro de validação apresentado, ou `null` se a última tentativa foi válida. */
  get lastError() {
    return this.#lastError;
  }

  /** Último resultado válido, ou `null` se ainda não houve cálculo válido. */
  get lastResult() {
    const last = this.#history[this.#history.length - 1];
    return last ? last.value : null;
  }

  /** Histórico (imutável do ponto de vista do chamador) dos cálculos válidos. */
  get history() {
    return this.#history.map((entry) => ({ ...entry }));
  }
}
