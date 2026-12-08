import { CalculationHistory } from './history.js';

function notify(onRecordError, error) {
  if (typeof onRecordError !== 'function') {
    return;
  }

  // Uma falha ao reportar não pode, ela própria, rebentar o fluxo de cálculo.
  try {
    onRecordError(error);
  } catch {
    /* ignorado de propósito */
  }
}

/**
 * Sessão de cálculo ativa.
 *
 * O histórico vive em memória e é descartado quando a sessão termina, pelo que
 * uma nova sessão começa sempre com o histórico vazio e posições a partir de 1.
 *
 * @param {object} [options]
 * @param {CalculationHistory} [options.history] coleção injetável (testes).
 * @param {(error: unknown) => void} [options.onRecordError] observador de falhas.
 */
export function createSession({ history, onRecordError } = {}) {
  const store = history ?? new CalculationHistory();

  let ended = false;
  /** @type {string | undefined} */
  let lastResult;

  return {
    /** @returns {CalculationHistory} */
    get history() {
      return store;
    },

    /** @returns {boolean} */
    get ended() {
      return ended;
    },

    /** Último resultado apresentado ao utilizador (independente do histórico). */
    get lastResult() {
      return lastResult;
    },

    /**
     * Regista um cálculo concluído com sucesso.
     *
     * É uma operação "best effort": o resultado apresentado ao utilizador é
     * registado em `lastResult` antes da escrita e qualquer falha inesperada na
     * coleção é silenciada, para nunca alterar a saída do cálculo nem provocar
     * um erro adicional.
     *
     * @param {string} expression
     * @param {string} result
     * @returns {Readonly<{position: number, expression: string, result: string}> | undefined}
     */
    record(expression, result) {
      if (ended) {
        return undefined;
      }

      lastResult = result;

      try {
        return store.append({ expression, result });
      } catch (error) {
        notify(onRecordError, error);
        return undefined;
      }
    },

    /** Termina a sessão e descarta a coleção em memória. */
    end() {
      ended = true;
      store.clear();
    },
  };
}
