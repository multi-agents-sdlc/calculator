/**
 * Domínio da calculadora.
 *
 * Contém operações puras, o erro de domínio e a conversão entre o texto
 * introduzido pelo utilizador e números. Não conhece terminal, menu nem
 * sessão — essas responsabilidades ficam em `operations.js`, `session.js`
 * e `cli.js`.
 */

/** Erro que representa uma regra de negócio violada (ex.: divisão por zero). */
export class DomainError extends Error {
  constructor(message, code = 'DOMAIN_ERROR') {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Converte uma linha introduzida pelo utilizador num operando numérico.
 *
 * @param {string} raw texto introduzido (pode conter espaços em volta)
 * @returns {{ ok: true, value: number } | { ok: false, message: string }}
 */
export function parseOperand(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, message: 'introduza um número como operando.' };
  }

  const trimmed = raw.trim();

  if (trimmed === '') {
    return { ok: false, message: 'o operando não pode estar vazio; introduza um número.' };
  }

  if (!DECIMAL_PATTERN.test(trimmed)) {
    return {
      ok: false,
      message: `"${trimmed}" não é um número válido; use apenas dígitos, sinal e vírgula ou ponto decimal.`,
    };
  }

  const value = Number(trimmed.replace(',', '.'));

  if (!Number.isFinite(value)) {
    return { ok: false, message: `"${trimmed}" não representa um número finito.` };
  }

  return { ok: true, value };
}

/**
 * Formata um resultado para apresentação, evitando ruído de vírgula flutuante.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new DomainError('O resultado não é um número válido.', 'INVALID_RESULT');
  }

  if (!Number.isFinite(value)) {
    throw new DomainError('O resultado não é um número finito.', 'NON_FINITE_RESULT');
  }

  if (Object.is(value, -0)) {
    return '0';
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  return String(Number(value.toPrecision(12)));
}

export function add(left, right) {
  return left + right;
}

export function subtract(left, right) {
  return left - right;
}

export function multiply(left, right) {
  return left * right;
}

export function divide(dividend, divisor) {
  if (divisor === 0) {
    throw new DomainError('Não é possível dividir por zero.', 'DIVISION_BY_ZERO');
  }

  return dividend / divisor;
}

export function power(base, exponent) {
  const result = base ** exponent;

  if (!Number.isFinite(result)) {
    throw new DomainError(
      `A potência ${formatNumber(base)} ^ ${formatNumber(exponent)} não produz um número finito.`,
      'NON_FINITE_RESULT',
    );
  }

  return result;
}

export function squareRoot(value) {
  if (value < 0) {
    throw new DomainError(
      'Não é possível calcular a raiz quadrada de um número negativo.',
      'NEGATIVE_SQUARE_ROOT',
    );
  }

  return Math.sqrt(value);
}
