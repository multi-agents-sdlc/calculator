/**
 * Regras de domínio da calculadora.
 *
 * Este módulo não conhece terminal, streams ou sessão: expõe apenas operações
 * aritméticas com aridade fixa e erros de domínio explícitos.
 */

export class DomainError extends Error {
  constructor(message, code = 'DOMAIN_ERROR') {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

export const OPERATIONS = Object.freeze({
  soma: Object.freeze({
    arity: 2,
    apply: (a, b) => a + b,
  }),
  subtracao: Object.freeze({
    arity: 2,
    apply: (a, b) => a - b,
  }),
  multiplicacao: Object.freeze({
    arity: 2,
    apply: (a, b) => a * b,
  }),
  divisao: Object.freeze({
    arity: 2,
    apply: (a, b) => {
      if (b === 0) {
        throw new DomainError('Divisão por zero não é permitida.', 'DIVISION_BY_ZERO');
      }
      return a / b;
    },
  }),
});

export const OPERATION_NAMES = Object.freeze(Object.keys(OPERATIONS));

/**
 * Aplica uma operação de domínio.
 *
 * @param {string} operation nome canónico da operação (ex.: "soma")
 * @param {number[]} operands operandos já convertidos para número
 * @returns {number} resultado finito
 * @throws {DomainError} operação desconhecida, aridade errada, operando inválido
 *   ou resultado não representável
 */
export function calculate(operation, operands) {
  const spec = OPERATIONS[operation];

  if (!spec) {
    throw new DomainError(`Operação desconhecida: "${operation}".`, 'UNKNOWN_OPERATION');
  }

  if (!Array.isArray(operands) || operands.length !== spec.arity) {
    const received = Array.isArray(operands) ? operands.length : 0;
    throw new DomainError(
      `A operação "${operation}" espera ${spec.arity} operando(s), recebeu ${received}.`,
      'INVALID_ARITY',
    );
  }

  for (const operand of operands) {
    if (!isFiniteNumber(operand)) {
      throw new DomainError(`Operando inválido: "${operand}".`, 'INVALID_OPERAND');
    }
  }

  const result = spec.apply(...operands);

  if (!Number.isFinite(result)) {
    throw new DomainError('O resultado não é um número finito.', 'NON_FINITE_RESULT');
  }

  return result;
}

/**
 * Formata um resultado sem ruído de vírgula flutuante (0.1 + 0.2 -> "0.3").
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (Number.isInteger(value)) {
    return String(value);
  }

  return String(Number(value.toPrecision(12)));
}
