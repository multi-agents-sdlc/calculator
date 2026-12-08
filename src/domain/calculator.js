/**
 * Domínio da calculadora: as quatro operações matemáticas fundamentais com
 * suporte a números inteiros e decimais.
 *
 * A aritmética é feita com `BigInt` sobre uma representação de ponto fixo
 * (`{ coefficient, scale }`, onde `valor = coefficient / 10^scale`), o que
 * elimina artefactos de vírgula flutuante (0.1 + 0.2 === "0.3") e permite
 * trabalhar com operandos muito grandes sem perda de precisão.
 *
 * Contrato público:
 * - `evaluate(a, b, operator)` lança erros tipados (`CalculatorError`).
 * - `calculate(a, b, operator)` nunca lança para erros de domínio: devolve
 *   `{ ok: true, ... }` ou `{ ok: false, error }`, para consumo direto pela UI.
 * - `formatDecimal(...)` / `formatResult(...)` normalizam a apresentação
 *   (4.0 -> "4", 0.30000000000000004 nunca acontece).
 */

/**
 * Casas decimais usadas como precisão do produto para resultados não exatos
 * (por exemplo dízimas). O arredondamento é "half up" (afastado de zero).
 */
export const DECIMAL_PRECISION = 10;

/** Símbolos apresentados ao utilizador no seletor de operação. */
export const OPERATORS = Object.freeze({
  add: '+',
  subtract: '-',
  multiply: '×',
  divide: '÷',
});

/** Operações suportadas, aceitando também os sinónimos ASCII de teclado. */
const OPERATION_BY_SYMBOL = new Map([
  ['+', 'add'],
  ['-', 'subtract'],
  ['×', 'multiply'],
  ['*', 'multiply'],
  ['x', 'multiply'],
  ['X', 'multiply'],
  ['÷', 'divide'],
  ['/', 'divide'],
]);

/** Nomes dos operandos usados nas mensagens de validação. */
export const OPERAND_LABELS = Object.freeze({
  first: 'primeiro operando',
  second: 'segundo operando',
});

const ERROR_CODES = Object.freeze({
  invalidOperand: 'INVALID_OPERAND',
  invalidOperator: 'INVALID_OPERATOR',
  divisionByZero: 'DIVISION_BY_ZERO',
});

/* -------------------------------------------------------------------------- */
/* Erros de domínio                                                           */
/* -------------------------------------------------------------------------- */

/** Base de todos os erros de domínio da calculadora. */
export class CalculatorError extends Error {
  /**
   * @param {string} code código estável para tradução/telemetria.
   * @param {string} message mensagem segura para apresentar ao utilizador.
   */
  constructor(code, message) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
  }
}

/** Operando ausente, vazio ou não numérico. */
export class InvalidOperandError extends CalculatorError {
  /**
   * @param {'first'|'second'} operand operando que falhou a validação.
   * @param {unknown} rawValue valor recebido (para diagnóstico do chamador).
   */
  constructor(operand, rawValue) {
    const label = OPERAND_LABELS[operand] ?? 'operando';
    const shown = rawValue === undefined ? '' : String(rawValue);
    const detail = shown.trim() === '' ? 'está vazio' : 'não é um número válido';
    super(
      ERROR_CODES.invalidOperand,
      `Operando inválido: o ${label} ${detail}${
        shown.trim() === '' ? '' : ` ("${shown}")`
      }. Introduza um número inteiro ou decimal.`,
    );
    this.name = 'InvalidOperandError';
    this.operand = operand;
    this.rawValue = rawValue;
  }
}

/** Operação ausente ou fora das quatro suportadas. */
export class InvalidOperatorError extends CalculatorError {
  /** @param {unknown} rawOperator */
  constructor(rawOperator) {
    const shown = rawOperator === undefined ? '' : String(rawOperator);
    super(
      ERROR_CODES.invalidOperator,
      shown.trim() === ''
        ? 'Operador inválido: selecione uma das operações +, -, × ou ÷.'
        : `Operador inválido: "${shown}". Selecione uma das operações +, -, × ou ÷.`,
    );
    this.name = 'InvalidOperatorError';
    this.rawOperator = rawOperator;
  }
}

/** Divisão por zero: nenhum valor numérico deve ser devolvido. */
export class DivisionByZeroError extends CalculatorError {
  constructor() {
    super(ERROR_CODES.divisionByZero, 'Divisão por zero');
    this.name = 'DivisionByZeroError';
  }
}

/* -------------------------------------------------------------------------- */
/* Aritmética decimal exata                                                   */
/* -------------------------------------------------------------------------- */

const POWERS_OF_TEN = [1n];

/**
 * @param {number} exponent expoente não negativo.
 * @returns {bigint} 10^exponent.
 */
function pow10(exponent) {
  if (!Number.isInteger(exponent) || exponent < 0) {
    throw new RangeError(`Expoente inválido: ${exponent}`);
  }
  for (let i = POWERS_OF_TEN.length; i <= exponent; i += 1) {
    POWERS_OF_TEN.push(POWERS_OF_TEN[i - 1] * 10n);
  }
  return POWERS_OF_TEN[exponent];
}

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Converte um operando (string ou number) para ponto fixo exato.
 * @param {unknown} raw
 * @param {'first'|'second'} operand
 * @returns {{ coefficient: bigint, scale: number }}
 */
function parseDecimal(raw, operand) {
  let text;

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      throw new InvalidOperandError(operand, raw);
    }
    text = String(raw);
  } else if (typeof raw === 'string') {
    text = raw;
  } else {
    throw new InvalidOperandError(operand, raw);
  }

  const normalized = text.trim().replace(/,/g, '.');
  if (normalized === '' || !DECIMAL_PATTERN.test(normalized)) {
    throw new InvalidOperandError(operand, text);
  }

  const negative = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]/, '');
  const [mantissa, exponentPart] = unsigned.split(/[eE]/);
  const exponent = exponentPart === undefined ? 0 : Number.parseInt(exponentPart, 10);

  const [integerPart, fractionPart = ''] = mantissa.split('.');
  const digits = `${integerPart === '' ? '0' : integerPart}${fractionPart}`;
  const magnitude = BigInt(digits);
  const coefficient = negative ? -magnitude : magnitude;
  let scale = fractionPart.length - exponent;

  if (scale < 0) {
    return normalize({ coefficient: coefficient * pow10(-scale), scale: 0 });
  }

  return normalize({ coefficient, scale });
}

/**
 * Remove zeros à direita para obter a representação canónica.
 * @param {{ coefficient: bigint, scale: number }} decimal
 * @returns {{ coefficient: bigint, scale: number }}
 */
function normalize({ coefficient, scale }) {
  let currentCoefficient = coefficient;
  let currentScale = scale;

  while (currentScale > 0 && currentCoefficient % 10n === 0n) {
    currentCoefficient /= 10n;
    currentScale -= 1;
  }

  return { coefficient: currentCoefficient, scale: currentScale };
}

/**
 * Alinha dois decimais na mesma escala.
 * @param {{ coefficient: bigint, scale: number }} a
 * @param {{ coefficient: bigint, scale: number }} b
 */
function align(a, b) {
  const scale = Math.max(a.scale, b.scale);
  return {
    x: a.coefficient * pow10(scale - a.scale),
    y: b.coefficient * pow10(scale - b.scale),
    scale,
  };
}

/**
 * Divisão inteira com arredondamento "half up" (afastado de zero).
 * @param {bigint} numerator
 * @param {bigint} denominator valor positivo.
 * @returns {bigint}
 */
function divideRounded(numerator, denominator) {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const absoluteRemainder = remainder < 0n ? -remainder : remainder;

  if (absoluteRemainder * 2n >= denominator) {
    return quotient + (numerator < 0n ? -1n : 1n);
  }

  return quotient;
}

/**
 * @param {string} operation
 * @param {{ coefficient: bigint, scale: number }} a
 * @param {{ coefficient: bigint, scale: number }} b
 * @param {number} precision
 * @returns {{ coefficient: bigint, scale: number }}
 */
function applyOperation(operation, a, b, precision) {
  switch (operation) {
    case 'add': {
      const { x, y, scale } = align(a, b);
      return { coefficient: x + y, scale };
    }
    case 'subtract': {
      const { x, y, scale } = align(a, b);
      return { coefficient: x - y, scale };
    }
    case 'multiply':
      return {
        coefficient: a.coefficient * b.coefficient,
        scale: a.scale + b.scale,
      };
    case 'divide': {
      if (b.coefficient === 0n) {
        throw new DivisionByZeroError();
      }

      let numerator = a.coefficient * pow10(b.scale + precision);
      let denominator = b.coefficient * pow10(a.scale);

      if (denominator < 0n) {
        numerator = -numerator;
        denominator = -denominator;
      }

      return { coefficient: divideRounded(numerator, denominator), scale: precision };
    }
    default:
      throw new InvalidOperatorError(operation);
  }
}

/**
 * Converte um símbolo/sinónimo de operação no nome canónico.
 * @param {unknown} operator
 * @returns {'add'|'subtract'|'multiply'|'divide'}
 */
export function resolveOperator(operator) {
  const key = typeof operator === 'string' ? operator.trim() : operator;
  const operation = OPERATION_BY_SYMBOL.get(key);
  if (operation === undefined) {
    throw new InvalidOperatorError(operator);
  }
  return operation;
}

/**
 * Formata um decimal em ponto fixo, sem casas decimais supérfluas
 * (4.0 -> "4") e sem notação científica.
 * @param {{ coefficient: bigint, scale: number }} decimal
 * @returns {string}
 */
export function formatDecimal(decimal) {
  const { coefficient, scale } = normalize(decimal);
  const negative = coefficient < 0n;
  let digits = (negative ? -coefficient : coefficient).toString();

  if (scale === 0) {
    return `${negative ? '-' : ''}${digits}`;
  }

  if (digits.length <= scale) {
    digits = digits.padStart(scale + 1, '0');
  }

  const splitAt = digits.length - scale;
  return `${negative ? '-' : ''}${digits.slice(0, splitAt)}.${digits.slice(splitAt)}`;
}

/* -------------------------------------------------------------------------- */
/* API pública                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Executa uma operação e devolve o resultado já normalizado.
 * Lança erros tipados para operando/operador inválido e divisão por zero.
 *
 * @param {string|number} operandA
 * @param {string|number} operandB
 * @param {string} operator símbolo '+', '-', '×' ou '÷' (aceita '*', 'x', '/').
 * @param {{ precision?: number }} [options]
 * @returns {{ ok: true, operation: string, operator: string, value: string, numericValue: number, precision: number }}
 */
export function evaluate(operandA, operandB, operator, options = {}) {
  const operation = resolveOperator(operator);
  const precision = options.precision ?? DECIMAL_PRECISION;

  if (!Number.isInteger(precision) || precision < 0) {
    throw new RangeError(`Precisão inválida: ${precision}`);
  }

  const a = parseDecimal(operandA, 'first');
  const b = parseDecimal(operandB, 'second');
  const raw = applyOperation(operation, a, b, precision);
  const value = formatDecimal(raw);

  return {
    ok: true,
    operation,
    operator: OPERATORS[operation],
    value,
    numericValue: Number(value),
    precision,
  };
}

/**
 * Versão segura de `evaluate` para a camada de apresentação: nunca lança para
 * erros de domínio. Em caso de erro devolve a mensagem a apresentar e garante
 * que nenhum valor numérico é exposto.
 *
 * @param {string|number} operandA
 * @param {string|number} operandB
 * @param {string} operator
 * @param {{ precision?: number }} [options]
 * @returns {{ ok: true, operation: string, operator: string, value: string, numericValue: number, precision: number }
 *   | { ok: false, error: { code: string, message: string, operand?: 'first'|'second' } }}
 */
export function calculate(operandA, operandB, operator, options = {}) {
  try {
    return evaluate(operandA, operandB, operator, options);
  } catch (error) {
    if (error instanceof CalculatorError) {
      return {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error instanceof InvalidOperandError ? { operand: error.operand } : {}),
        },
      };
    }

    throw error;
  }
}
