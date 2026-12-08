/**
 * Catálogo de operações e textos do menu/ajuda.
 *
 * Única fonte de verdade para o menu numerado, para o número de operandos
 * pedidos ao utilizador e para a ajuda apresentada.
 */

import {
  add,
  divide,
  multiply,
  power,
  squareRoot,
  subtract,
} from '../domain/calculator.js';

/**
 * @typedef {Object} Operation
 * @property {string} id número introduzido pelo utilizador no menu
 * @property {string} name nome legível da operação
 * @property {string} symbol símbolo usado na ajuda
 * @property {string[]} operandLabels rótulos dos operandos, pela ordem em que são pedidos
 * @property {(operands: number[]) => number} compute executa a operação de domínio
 */

/** @type {Operation[]} */
export const OPERATIONS = [
  {
    id: '1',
    name: 'Soma',
    symbol: '+',
    operandLabels: ['Primeiro número', 'Segundo número'],
    compute: ([a, b]) => add(a, b),
  },
  {
    id: '2',
    name: 'Subtração',
    symbol: '-',
    operandLabels: ['Primeiro número', 'Segundo número'],
    compute: ([a, b]) => subtract(a, b),
  },
  {
    id: '3',
    name: 'Multiplicação',
    symbol: 'x',
    operandLabels: ['Primeiro número', 'Segundo número'],
    compute: ([a, b]) => multiply(a, b),
  },
  {
    id: '4',
    name: 'Divisão',
    symbol: '/',
    operandLabels: ['Dividendo', 'Divisor'],
    compute: ([a, b]) => divide(a, b),
  },
  {
    id: '5',
    name: 'Potência',
    symbol: '^',
    operandLabels: ['Base', 'Expoente'],
    compute: ([a, b]) => power(a, b),
  },
  {
    id: '6',
    name: 'Raiz quadrada',
    symbol: 'sqrt',
    operandLabels: ['Número'],
    compute: ([a]) => squareRoot(a),
  },
];

export const MENU_TITLE = 'Escolhe uma operação:';

export const MENU_COMMANDS_HINT =
  'Comandos: "ajuda" (ou "?") para ver a ajuda e "sair" (ou "exit") para terminar.';

export const PROMPT = '> ';

export const HELP_ALIASES = ['ajuda', 'help', '?'];

export const EXIT_ALIASES = ['sair', 'exit', 'q', 'fim'];

/**
 * Procura uma operação pelo número introduzido no menu.
 *
 * @param {string} value
 * @returns {Operation | null}
 */
export function findOperation(value) {
  const normalized = String(value ?? '').trim();

  return OPERATIONS.find((operation) => operation.id === normalized) ?? null;
}

/**
 * @param {Operation} operation
 * @returns {string}
 */
function describeArity(operation) {
  const total = operation.operandLabels.length;

  return total === 1 ? '1 operando' : `${total} operandos`;
}

/**
 * Menu numerado com operações, comando de ajuda e comando de saída.
 *
 * @returns {string}
 */
export function renderMenu() {
  const lines = [MENU_TITLE];

  for (const operation of OPERATIONS) {
    lines.push(`  ${operation.id}) ${operation.name} (${operation.symbol})`);
  }

  lines.push(MENU_COMMANDS_HINT);

  return `${lines.join('\n')}\n${PROMPT}`;
}

/**
 * Ajuda com operações e comandos disponíveis, incluindo a forma de sair.
 *
 * @returns {string}
 */
export function renderHelp() {
  const lines = ['--- Ajuda ---', 'Operações disponíveis:'];

  for (const operation of OPERATIONS) {
    lines.push(
      `  ${operation.id}) ${operation.name} (${operation.symbol}) - ${describeArity(operation)}`,
    );
  }

  lines.push('Comandos:');
  lines.push('  ajuda | help | ?  - mostrar esta ajuda');
  lines.push('  sair  | exit | q  - terminar a aplicação (código de saída 0)');
  lines.push('Dica: podes usar vírgula decimal (ex.: 3,5) e números negativos (ex.: -2).');
  lines.push('-------------');

  return lines.join('\n');
}
