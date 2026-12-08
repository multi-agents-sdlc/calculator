import { calculate } from './calculator.mjs';

/**
 * Sessão de cálculo: mantém o estado entre tentativas para que um erro de
 * validação não obrigue a reiniciar a aplicação.
 *
 * A interface deve tratar o resultado devolvido por `submit` como o único
 * contrato: `ok === false` significa "mostrar mensagem junto do campo
 * `field`" e manter o formulário preenchido para nova tentativa.
 *
 * @typedef {ReturnType<typeof calculate>} CalculationOutcome
 * @typedef {{ code: string, message: string, field: string | null }} LastError
 */

/**
 * @param {unknown} value
 * @returns {unknown}
 */
function snapshotValue(value) {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }

  return undefined;
}

/**
 * Cria uma sessão de cálculo independente.
 *
 * @returns {{
 *   submit: (input?: { firstOperand?: unknown, secondOperand?: unknown, operator?: unknown }) => CalculationOutcome,
 *   readonly lastError: LastError | null,
 *   readonly attempts: number,
 *   readonly history: ReadonlyArray<CalculationOutcome>,
 *   reset: () => void,
 * }}
 */
export function createCalculatorSession() {
  /** @type {CalculationOutcome[]} */
  const history = [];
  /** @type {LastError | null} */
  let lastError = null;

  return {
    /**
     * Submete um cálculo. Nunca lança: devolve sempre um resultado
     * estruturado e mantém a sessão utilizável para a tentativa seguinte.
     *
     * @param {{ firstOperand?: unknown, secondOperand?: unknown, operator?: unknown }} [input]
     * @returns {CalculationOutcome}
     */
    submit(input = {}) {
      const outcome = calculate({
        firstOperand: snapshotValue(input?.firstOperand),
        secondOperand: snapshotValue(input?.secondOperand),
        operator: snapshotValue(input?.operator),
      });

      lastError = outcome.ok
        ? null
        : { code: outcome.code, message: outcome.message, field: outcome.field };
      history.push(outcome);

      return outcome;
    },

    get lastError() {
      return lastError;
    },

    get attempts() {
      return history.length;
    },

    get history() {
      return Object.freeze([...history]);
    },

    reset() {
      history.length = 0;
      lastError = null;
    },
  };
}
