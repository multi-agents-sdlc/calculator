import { CalculatorError } from './errors.js';

/**
 * Executa uma operação do registo com os operandos fornecidos.
 *
 * Valida as invariantes mínimas do domínio (operação existente, aridade
 * correta, operandos finitos, resultado finito) antes de devolver o valor.
 *
 * @param {{ name: string, arity: number, apply: (...operands: number[]) => number }} operation
 * @param {number[]} operands
 * @returns {number}
 */
export function evaluate(operation, operands) {
  if (!operation || typeof operation.apply !== 'function') {
    throw new CalculatorError('UNKNOWN_OPERATION', 'Operação desconhecida.');
  }
  if (!Array.isArray(operands) || operands.length !== operation.arity) {
    throw new CalculatorError(
      'WRONG_ARITY',
      `A operação "${operation.name}" espera ${operation.arity} operandos.`,
    );
  }
  for (const operand of operands) {
    if (typeof operand !== 'number' || !Number.isFinite(operand)) {
      throw new CalculatorError('INVALID_OPERAND', 'Os operandos têm de ser números finitos.');
    }
  }

  const result = operation.apply(...operands);
  if (typeof result !== 'number' || !Number.isFinite(result)) {
    throw new CalculatorError('NON_FINITE_RESULT', 'O resultado não é um número finito.');
  }
  return result;
}

/**
 * Formata um resultado para apresentação no terminal.
 *
 * Arredonda a 12 algarismos significativos para esconder ruído de vírgula
 * flutuante (ex.: 0.1 + 0.2) sem alterar o valor calculado no domínio.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CalculatorError('NON_FINITE_RESULT', 'O resultado não é um número finito.');
  }
  const rounded = Number.parseFloat(value.toPrecision(12));
  return String(rounded);
}
