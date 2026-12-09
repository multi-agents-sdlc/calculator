/**
 * Política de formatação do resultado de um cálculo.
 *
 * - Tipo numérico: `number` (IEEE 754, dupla precisão).
 * - Separador decimal: `.` (independente de locale, para saída consistente).
 * - Sem arredondamento silencioso para inteiro: `7.5 / 2` apresenta `3.75`.
 * - Sem zeros decimais supérfluos: `9 / 3` apresenta `3`, não `3.0`.
 * - `-0` é normalizado para `0`.
 */

import { InvalidOperandError } from './errors.js';

/**
 * Converte um resultado numérico na representação textual estável da aplicação.
 *
 * Usa a representação mais curta que preserva o valor exatamente (round-trip),
 * pelo que não introduz perda de precisão nem zeros supérfluos.
 *
 * @throws {InvalidOperandError} quando o valor não é um número finito.
 */
export function formatNumber(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidOperandError('result', value);
  }

  // Normaliza o zero negativo (`-0` → `0`).
  if (value === 0) {
    return '0';
  }

  return String(value);
}
