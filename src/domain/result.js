import { CalculatorError } from './errors.js';

/**
 * Resultado de uma operação de domínio.
 *
 * A calculadora usa um resultado explícito em vez de excepções no caminho
 * normal: assim o chamador nunca confunde "erro" com "valor calculado" e o
 * teste consegue afirmar a ausência de valor num erro.
 *
 * @template T
 * @typedef {{ ok: true, value: T } | { ok: false, error: CalculatorError }} Result
 */

/**
 * @template T
 * @param {T} value
 * @returns {Result<T>}
 */
export function ok(value) {
  return { ok: true, value };
}

/**
 * @param {string} code Um valor de `ErrorCode`.
 * @param {Record<string, unknown>} [details]
 * @returns {Result<never>}
 */
export function fail(code, details = {}) {
  return { ok: false, error: new CalculatorError(code, details) };
}

/**
 * @template T
 * @param {Result<T> | undefined | null} result
 * @returns {result is { ok: true, value: T }}
 */
export function isOk(result) {
  return Boolean(result) && result.ok === true;
}
