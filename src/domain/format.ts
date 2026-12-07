/**
 * Formatação de resultados numéricos.
 *
 * Esta é a única fonte de verdade do formato apresentado ao utilizador: tanto a
 * saída normal de um cálculo como o histórico da sessão usam esta função, para
 * que os resultados apareçam sempre com o mesmo formato independentemente do
 * contexto em que são mostrados.
 */

/** Número de dígitos significativos usados para eliminar ruído de vírgula flutuante. */
const SIGNIFICANT_DIGITS = 12;

/**
 * Converte um resultado numérico na representação textual estável da aplicação.
 *
 * - Inteiros são impressos sem casas decimais (`4`).
 * - Decimais mantêm as casas significativas (`0.25`), sem zeros à direita.
 * - `-0` é apresentado como `0`.
 */
export function formatResult(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError('Não é possível formatar um valor não finito.');
  }

  if (Object.is(value, -0)) {
    return '0';
  }

  if (Number.isInteger(value)) {
    return value.toString();
  }

  return Number(value.toPrecision(SIGNIFICANT_DIGITS)).toString();
}
