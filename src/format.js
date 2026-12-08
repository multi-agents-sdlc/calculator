/**
 * @typedef {{ ok: true, value: number } | { ok: false, error: { code: string, message: string, position: number | null, operator: string | null } }} CalculationResult
 */

/**
 * Formata um resultado para apresentação ao utilizador.
 *
 * Erros incluem sempre a mensagem e, quando existe, a posição do carácter
 * problemático — legível em texto simples, sem stack traces.
 *
 * @param {CalculationResult} result
 * @returns {string}
 */
export function formatResult(result) {
  if (result.ok) {
    return `Resultado: ${result.value}`;
  }

  const { message, position } = result.error;
  return position === null ? message : `${message} (posição ${position})`;
}
