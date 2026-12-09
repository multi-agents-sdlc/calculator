/**
 * Regras aritméticas puras da calculadora.
 *
 * Este módulo não conhece a consola, o menu nem qualquer detalhe de
 * transporte: recebe dados, aplica as regras e devolve resultados ou
 * lança erros de domínio. É por isso diretamente testável em unidade.
 */

/** Erro de domínio para divisão por zero. */
export class DivisionByZeroError extends Error {
  constructor(message = 'Não é possível dividir por zero.') {
    super(message);
    this.name = 'DivisionByZeroError';
  }
}

/** Erro de domínio para uma opção de menu ou operando inválido. */
export class InvalidInputError extends Error {
  constructor(message = 'Entrada inválida.') {
    super(message);
    this.name = 'InvalidInputError';
  }
}

/** Código da opção de saída do menu. */
export const EXIT_OPTION = '5';

/** Operações disponíveis, indexadas pela opção apresentada no menu. */
export const OPERATIONS = Object.freeze({
  '1': Object.freeze({
    id: 'add',
    label: 'Adição',
    symbol: '+',
    apply: (left, right) => left + right,
  }),
  '2': Object.freeze({
    id: 'subtract',
    label: 'Subtração',
    symbol: '-',
    apply: (left, right) => left - right,
  }),
  '3': Object.freeze({
    id: 'multiply',
    label: 'Multiplicação',
    symbol: '×',
    apply: (left, right) => left * right,
  }),
  '4': Object.freeze({
    id: 'divide',
    label: 'Divisão',
    symbol: '÷',
    apply: (left, right) => {
      if (right === 0) {
        throw new DivisionByZeroError();
      }
      return left / right;
    },
  }),
});

/**
 * Devolve a operação associada a uma opção do menu.
 * @param {string} option
 */
export function getOperation(option) {
  if (typeof option !== 'string') {
    throw new InvalidInputError(
      `Opção inválida: ${JSON.stringify(option)}. Escolha uma opção de 1 a ${EXIT_OPTION}.`,
    );
  }

  const operation = OPERATIONS[option];

  if (!operation) {
    throw new InvalidInputError(
      `Opção inválida: "${option}". Escolha uma opção de 1 a ${EXIT_OPTION}.`,
    );
  }

  return operation;
}

/**
 * Converte uma entrada de texto num número finito.
 * Aceita inteiros, decimais com ponto ou vírgula e valores negativos.
 * @param {unknown} raw
 * @param {string} [fieldLabel]
 * @returns {number}
 */
export function parseNumber(raw, fieldLabel = 'o operando') {
  const hint = 'Introduza um número (ex.: 3, -4.5).';

  if (typeof raw !== 'string') {
    throw new InvalidInputError(`Valor inválido para ${fieldLabel}: ${hint}`);
  }

  const trimmed = raw.trim();

  if (trimmed === '') {
    throw new InvalidInputError(`Valor inválido para ${fieldLabel}: entrada vazia. ${hint}`);
  }

  const normalized = trimmed.replace(',', '.');
  const decimalPattern = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

  if (!decimalPattern.test(normalized)) {
    throw new InvalidInputError(`Valor inválido para ${fieldLabel}: "${trimmed}". ${hint}`);
  }

  const value = Number(normalized);

  if (!Number.isFinite(value)) {
    throw new InvalidInputError(`Valor inválido para ${fieldLabel}: "${trimmed}". ${hint}`);
  }

  return value;
}

/**
 * Aplica uma operação a dois operandos numéricos já validados.
 * @param {string} option
 * @param {number} left
 * @param {number} right
 * @returns {number}
 */
export function calculate(option, left, right) {
  const operation = getOperation(option);

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    throw new InvalidInputError('Os operandos devem ser números válidos.');
  }

  return operation.apply(left, right);
}

/**
 * Formata o resultado da operação para apresentação no terminal.
 * @param {{ symbol: string, apply: (a: number, b: number) => number }} operation
 * @param {number} left
 * @param {number} right
 * @returns {string}
 */
export function formatResult(operation, left, right) {
  return `${left} ${operation.symbol} ${right} = ${operation.apply(left, right)}`;
}
