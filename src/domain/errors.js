/**
 * Codigos de erro de dominio da calculadora.
 *
 * Sao valores estaveis: a mensagem mostrada ao utilizador e derivada do
 * codigo (ver `messages.js`), nunca o contrario. Assim o dominio nao depende
 * do idioma nem do transporte (consola, HTTP, etc.).
 */
export const ERROR_CODES = Object.freeze({
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  UNKNOWN_OPERATOR: 'UNKNOWN_OPERATOR',
  INVALID_NUMBER: 'INVALID_NUMBER',
  INVALID_FORMAT: 'INVALID_FORMAT',
});

/**
 * @template T
 * @typedef {{ ok: true, value: T }} Success
 */

/**
 * @typedef {{ ok: false, error: { code: string } }} Failure
 */

/**
 * @template T
 * @typedef {Success<T> | Failure} Result
 */

/**
 * @template T
 * @param {T} value
 * @returns {Success<T>}
 */
export function success(value) {
  return { ok: true, value };
}

/**
 * @param {string} code
 * @returns {Failure}
 */
export function failure(code) {
  return { ok: false, error: { code } };
}
