/**
 * Catálogo de operações e comandos da calculadora, mais os textos de menu e
 * de ajuda. É a única fonte de verdade sobre "o que a aplicação sabe fazer",
 * partilhada entre o menu, a ajuda e a resolução da entrada do utilizador.
 */

import {
  add,
  divide,
  formatNumber,
  multiply,
  power,
  squareRoot,
  subtract,
} from './calculator.js';

/** Operações suportadas, numeradas pela ordem apresentada no menu. */
export const OPERATIONS = Object.freeze([
  Object.freeze({
    id: 1,
    name: 'soma',
    label: 'Soma',
    syntax: 'a + b',
    description: 'devolve a soma de dois números',
    operandLabels: Object.freeze(['a', 'b']),
    apply: (operands) => add(operands[0], operands[1]),
    render: (operands) => `${formatNumber(operands[0])} + ${formatNumber(operands[1])}`,
  }),
  Object.freeze({
    id: 2,
    name: 'subtracao',
    label: 'Subtração',
    syntax: 'a - b',
    description: 'devolve a diferença entre dois números',
    operandLabels: Object.freeze(['a', 'b']),
    apply: (operands) => subtract(operands[0], operands[1]),
    render: (operands) => `${formatNumber(operands[0])} - ${formatNumber(operands[1])}`,
  }),
  Object.freeze({
    id: 3,
    name: 'multiplicacao',
    label: 'Multiplicação',
    syntax: 'a x b',
    description: 'devolve o produto de dois números',
    operandLabels: Object.freeze(['a', 'b']),
    apply: (operands) => multiply(operands[0], operands[1]),
    render: (operands) => `${formatNumber(operands[0])} x ${formatNumber(operands[1])}`,
  }),
  Object.freeze({
    id: 4,
    name: 'divisao',
    label: 'Divisão',
    syntax: 'a / b',
    description: 'devolve o quociente de dois números (b não pode ser zero)',
    operandLabels: Object.freeze(['a', 'b']),
    apply: (operands) => divide(operands[0], operands[1]),
    render: (operands) => `${formatNumber(operands[0])} / ${formatNumber(operands[1])}`,
  }),
  Object.freeze({
    id: 5,
    name: 'potencia',
    label: 'Potência',
    syntax: 'a ^ b',
    description: 'eleva o primeiro número ao segundo',
    operandLabels: Object.freeze(['base', 'expoente']),
    apply: (operands) => power(operands[0], operands[1]),
    render: (operands) => `${formatNumber(operands[0])} ^ ${formatNumber(operands[1])}`,
  }),
  Object.freeze({
    id: 6,
    name: 'raiz-quadrada',
    label: 'Raiz quadrada',
    syntax: 'raiz(a)',
    description: 'devolve a raiz quadrada de um número não negativo',
    operandLabels: Object.freeze(['a']),
    apply: (operands) => squareRoot(operands[0]),
    render: (operands) => `raiz(${formatNumber(operands[0])})`,
  }),
]);

/** Comando de ajuda: mostra operações e comandos sem sair da sessão. */
export const HELP_COMMAND = Object.freeze({
  name: 'ajuda',
  aliases: Object.freeze(['ajuda', 'a', 'h', 'help', '?']),
  description: 'mostra a lista de operações e comandos disponíveis',
});

/** Comando de saída: encerra a aplicação de forma controlada. */
export const EXIT_COMMAND = Object.freeze({
  name: 'sair',
  aliases: Object.freeze(['sair', 's', 'q', 'exit', '0']),
  description: 'encerra a aplicação',
});

export const COMMANDS = Object.freeze([HELP_COMMAND, EXIT_COMMAND]);

const NUMERIC_PATTERN = /^\d+$/;

/**
 * Interpreta uma linha introduzida no menu.
 *
 * @param {string} rawLine
 * @param {ReadonlyArray<object>} [operations]
 * @returns {{ type: 'help' }
 *   | { type: 'exit' }
 *   | { type: 'operation', operation: object }
 *   | { type: 'invalid', reason: 'empty' | 'unknown-number' | 'unknown-option', input: string }}
 */
export function resolveCommand(rawLine, operations = OPERATIONS) {
  const input = typeof rawLine === 'string' ? rawLine.trim() : '';

  if (input === '') {
    return { type: 'invalid', reason: 'empty', input: '' };
  }

  const normalized = input.toLowerCase();

  if (HELP_COMMAND.aliases.includes(normalized)) {
    return { type: 'help' };
  }

  if (EXIT_COMMAND.aliases.includes(normalized)) {
    return { type: 'exit' };
  }

  if (NUMERIC_PATTERN.test(normalized)) {
    const operation = operations.find((candidate) => String(candidate.id) === normalized);

    if (operation) {
      return { type: 'operation', operation };
    }

    return { type: 'invalid', reason: 'unknown-number', input };
  }

  return { type: 'invalid', reason: 'unknown-option', input };
}

/**
 * Linhas do menu numerado apresentado no arranque e após cada ciclo.
 *
 * @param {ReadonlyArray<object>} [operations]
 * @returns {string[]}
 */
export function buildMenuLines(operations = OPERATIONS) {
  const lines = ['', '=== Calculadora ===', 'Escolha uma operação introduzindo o respectivo número:'];

  for (const operation of operations) {
    lines.push(`  ${operation.id} - ${operation.label} (${operation.syntax})`);
  }

  lines.push('');
  lines.push(
    `Comandos: "${HELP_COMMAND.name}" para ajuda, "${EXIT_COMMAND.name}" para encerrar a aplicação.`,
  );
  lines.push('Opção:');

  return lines;
}

/**
 * Linhas da ajuda: operações numeradas com descrição e forma de introdução,
 * terminando com os comandos de ajuda e de saída.
 *
 * @param {ReadonlyArray<object>} [operations]
 * @returns {string[]}
 */
export function buildHelpLines(operations = OPERATIONS) {
  const lines = ['', '=== Ajuda da calculadora ===', 'Operações disponíveis:'];

  for (const operation of operations) {
    lines.push(`  ${operation.id} - ${operation.label}: ${operation.description} (${operation.syntax})`);
  }

  lines.push('', 'Comandos disponíveis:');

  for (const command of COMMANDS) {
    lines.push(`  ${command.name} (${command.aliases.join(', ')}) - ${command.description}`);
  }

  lines.push(
    '',
    'Como introduzir:',
    '  - Escolha a operação pelo número e introduza um operando por linha.',
    '  - Os operandos aceitam "." ou "," como separador decimal e podem ser negativos.',
    `  - Escreva "${HELP_COMMAND.name}" a qualquer momento para rever esta ajuda.`,
    `  - Escreva "${EXIT_COMMAND.name}" para terminar a aplicação.`,
  );

  return lines;
}
