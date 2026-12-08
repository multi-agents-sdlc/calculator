/**
 * Validação e conversão de operandos.
 *
 * Todo o input externo é tratado como não confiável: aceita-se texto (o que a
 * interface envia) ou `number`, mas apenas valores numéricos finitos passam.
 */

import { normalizeDecimal } from './decimal';
import { InvalidOperandError, type OperandPosition } from './errors';

/** Formato aceite: inteiro ou decimal, com sinal opcional. */
const NUMERIC_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

/**
 * Converte um operando em `number` normalizado.
 * Lança `InvalidOperandError` (com o operando identificado) quando o valor está
 * vazio ou não é numérico.
 */
export function parseOperand(raw: string | number, position: OperandPosition): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      throw new InvalidOperandError(position, String(raw), 'NOT_A_NUMBER');
    }

    return normalizeDecimal(raw);
  }

  const trimmed = raw.trim();

  if (trimmed === '') {
    throw new InvalidOperandError(position, raw, 'EMPTY');
  }

  // Aceita vírgula como separador decimal (uso comum em português).
  const canonical = trimmed.replace(',', '.');

  if (!NUMERIC_PATTERN.test(canonical)) {
    throw new InvalidOperandError(position, raw, 'NOT_A_NUMBER');
  }

  const value = Number(canonical);

  if (!Number.isFinite(value)) {
    throw new InvalidOperandError(position, raw, 'NOT_A_NUMBER');
  }

  return normalizeDecimal(value);
}
