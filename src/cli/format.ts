import type { CalculationResult } from '../domain/calculator.js';

const MAX_SIGNIFICANT_DIGITS = 12;

export type ParsedOperand =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly message: string };

/**
 * Converte a entrada do utilizador num operando numérico.
 *
 * Aceita vírgula ou ponto como separador decimal (convenção pt-PT e pt-BR).
 */
export function parseOperand(raw: string): ParsedOperand {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return {
      ok: false,
      message: 'Erro: o operando não pode estar vazio. Introduza um número.',
    };
  }

  const normalized = trimmed.replace(/\s+/g, '').replace(',', '.');
  const value = Number(normalized);

  if (!Number.isFinite(value)) {
    return {
      ok: false,
      message: `Erro: "${trimmed}" não é um número válido.`,
    };
  }

  return { ok: true, value };
}

/**
 * Formata um número para apresentação, evitando ruído de vírgula flutuante
 * (por exemplo 0.1 + 0.2) e usando a vírgula como separador decimal.
 */
export function formatNumber(value: number): string {
  const rounded = Number.parseFloat(value.toPrecision(MAX_SIGNIFICANT_DIGITS));
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return String(normalized).replace('.', ',');
}

/**
 * Descreve o cálculo de forma identificável: operação aplicada e resultado.
 */
export function describeCalculation(result: CalculationResult): string {
  const { operation, operands, value } = result;
  const expression =
    operation.arity === 1
      ? `${operation.symbol}${formatNumber(operands[0])}`
      : operands.map((operand) => formatNumber(operand)).join(` ${operation.symbol} `);

  return `Resultado: ${expression} = ${formatNumber(value)}`;
}
