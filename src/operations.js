import { CalculatorError } from './errors.js';

/**
 * Registo único das operações suportadas pela calculadora.
 *
 * O menu, o parser e a execução derivam todos deste registo. É esta fonte
 * única que garante o critério de aceitação "cada operação listada
 * corresponde a uma operação efetivamente suportada, sem entradas fictícias".
 *
 * Forma de cada entrada:
 * - `id`: identificador estável da operação.
 * - `name`: comando canónico mostrado no menu.
 * - `aliases`: nomes e símbolos aceites na linha de comandos.
 * - `arity`: número de operandos exigidos.
 * - `syntax`: sufixo de sintaxe (usado no menu).
 * - `description`: descrição curta para o menu.
 * - `apply(...operands)`: implementação pura; lança `CalculatorError` em
 *   situações de domínio inválidas (ex.: divisão por zero).
 *
 * @type {ReadonlyArray<{
 *   id: string,
 *   name: string,
 *   aliases: ReadonlyArray<string>,
 *   arity: number,
 *   syntax: string,
 *   description: string,
 *   apply: (...operands: number[]) => number,
 * }>}
 */
export const OPERATIONS = Object.freeze([
  Object.freeze({
    id: 'addition',
    name: 'soma',
    aliases: Object.freeze(['soma', 'somar', 'add', '+']),
    arity: 2,
    syntax: '<a> <b>',
    description: 'Adição de dois números',
    apply: (a, b) => a + b,
  }),
  Object.freeze({
    id: 'subtraction',
    name: 'subtracao',
    aliases: Object.freeze(['subtracao', 'subtração', 'subtrair', 'sub', '-']),
    arity: 2,
    syntax: '<a> <b>',
    description: 'Subtração do primeiro pelo segundo',
    apply: (a, b) => a - b,
  }),
  Object.freeze({
    id: 'multiplication',
    name: 'multiplicacao',
    aliases: Object.freeze(['multiplicacao', 'multiplicação', 'multiplicar', 'mult', 'mul', '*', 'x']),
    arity: 2,
    syntax: '<a> <b>',
    description: 'Multiplicação de dois números',
    apply: (a, b) => a * b,
  }),
  Object.freeze({
    id: 'division',
    name: 'divisao',
    aliases: Object.freeze(['divisao', 'divisão', 'dividir', 'div', '/', ':']),
    arity: 2,
    syntax: '<a> <b>',
    description: 'Divisão do primeiro pelo segundo',
    apply: (a, b) => {
      if (b === 0) {
        throw new CalculatorError('DIVISION_BY_ZERO', 'Não é possível dividir por zero.');
      }
      return a / b;
    },
  }),
]);

/**
 * Índice de resolução alias -> operação.
 *
 * @param {ReadonlyArray<{ aliases: ReadonlyArray<string> }>} [operations]
 * @returns {Map<string, object>}
 */
export function buildOperationIndex(operations = OPERATIONS) {
  const index = new Map();
  for (const operation of operations) {
    for (const alias of operation.aliases) {
      index.set(alias.toLowerCase(), operation);
    }
  }
  return index;
}

/**
 * Resolve um comando (nome canónico ou alias) para a operação correspondente.
 *
 * @param {string} command
 * @param {ReadonlyArray<object>} [operations]
 * @returns {object | undefined}
 */
export function findOperation(command, operations = OPERATIONS) {
  if (typeof command !== 'string' || command === '') {
    return undefined;
  }
  return buildOperationIndex(operations).get(command.toLowerCase());
}
