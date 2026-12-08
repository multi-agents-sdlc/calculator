/**
 * Aritmética e formatação decimal do núcleo de cálculo.
 *
 * Os operandos chegam como texto, são normalizados para `number` e todas as
 * operações devolvem valores já normalizados para a precisão decimal definida
 * pelo produto. Assim `0.1 + 0.2` apresenta `0.3` e não
 * `0.30000000000000004`.
 */

import { CalculatorError } from './errors';

/** Casas decimais suportadas pelo produto. */
export const DECIMAL_PRECISION = 12;

const SCALE = 10 ** DECIMAL_PRECISION;

/**
 * Normaliza um valor para a precisão decimal do produto.
 * Remove artefactos de vírgula flutuante e converte `-0` em `0`.
 */
export function normalizeDecimal(value: number): number {
  if (!Number.isFinite(value)) {
    throw new CalculatorError('INVALID_RESULT', 'O resultado não é um número finito.');
  }

  const scaled = value * SCALE;
  // Valores demasiado grandes para escalar mantêm-se como estão (já são inteiros
  // na prática e escalá-los produziria `Infinity`).
  if (!Number.isFinite(scaled)) {
    return value;
  }

  const rounded = Math.round(scaled) / SCALE;
  // `Math.round(-0.4)` devolve `-0`; a apresentação não deve distinguir sinal.
  return rounded === 0 ? 0 : rounded;
}

/**
 * Número de casas decimais significativas de um valor, dentro da precisão
 * suportada. Usado para alinhar as escalas antes de somar.
 */
export function decimalPlaces(value: number): number {
  const absolute = Math.abs(value);

  if (!Number.isFinite(absolute)) {
    throw new CalculatorError('INVALID_RESULT', 'O resultado não é um número finito.');
  }

  if (Number.isInteger(absolute)) {
    return 0;
  }

  const plain = absolute.toFixed(DECIMAL_PRECISION).replace(/0+$/, '');
  const dotIndex = plain.indexOf('.');

  return dotIndex === -1 ? 0 : plain.length - dotIndex - 1;
}

/**
 * Soma exacta (ao nível da precisão do produto) de dois decimais.
 * Alinha as escalas dos operandos para evitar erros binários de vírgula
 * flutuante antes de normalizar o resultado.
 */
export function addDecimals(left: number, right: number): number {
  const scale = 10 ** Math.max(decimalPlaces(left), decimalPlaces(right));

  if (!Number.isFinite(scale)) {
    return normalizeDecimal(left + right);
  }

  const sum = Math.round(left * scale) + Math.round(right * scale);

  return normalizeDecimal(sum / scale);
}

/**
 * Formata um valor para apresentação: sem casas decimais supérfluas
 * (`4` em vez de `4.0`) e sem notação científica dentro da precisão suportada.
 */
export function formatDecimal(value: number): string {
  const normalized = normalizeDecimal(value);

  if (Number.isInteger(normalized) && Math.abs(normalized) < 1e21) {
    return normalized.toFixed(0);
  }

  const fixed = normalized.toFixed(DECIMAL_PRECISION).replace(/0+$/, '');

  return fixed.endsWith('.') ? fixed.slice(0, -1) : fixed;
}
