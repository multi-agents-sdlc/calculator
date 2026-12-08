/**
 * Transforma uma linha escrita no terminal numa intenção da aplicação.
 *
 * O parser não executa cálculos nem escreve na saída: devolve uma descrição
 * estrutural que a sessão interpreta.
 */

import { OPERATIONS } from '../domain/calculator.js';

export const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit', 'q', 'encerrar']);

export const HELP_COMMANDS = Object.freeze(['ajuda', 'help', '?', 'h']);

export const OPERATION_ALIASES = Object.freeze({
  soma: 'soma',
  somar: 'soma',
  add: 'soma',
  '+': 'soma',
  subtracao: 'subtracao',
  subtrair: 'subtracao',
  sub: 'subtracao',
  '-': 'subtracao',
  multiplicacao: 'multiplicacao',
  multiplicar: 'multiplicacao',
  mult: 'multiplicacao',
  '*': 'multiplicacao',
  divisao: 'divisao',
  dividir: 'divisao',
  div: 'divisao',
  '/': 'divisao',
});

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Converte um token em número, rejeitando tudo o que não seja notação decimal
 * explícita (evita aceitar "0x10", "Infinity" ou "2abc").
 *
 * @param {unknown} token
 * @returns {number | null} número finito ou null quando o token é inválido
 */
export function parseOperand(token) {
  if (typeof token !== 'string') {
    return null;
  }

  const candidate = token.trim();

  if (!NUMBER_PATTERN.test(candidate)) {
    return null;
  }

  const value = Number(candidate);

  return Number.isFinite(value) ? value : null;
}

/**
 * @typedef {{ type: 'empty', raw: string }
 *   | { type: 'exit', raw: string }
 *   | { type: 'help', raw: string }
 *   | { type: 'invalid', reason: 'unknown_command', command: string, raw: string }
 *   | { type: 'invalid', reason: 'invalid_arity', operation: string, expected: number, received: number, raw: string }
 *   | { type: 'invalid', reason: 'invalid_operand', operation: string, operand: string, raw: string }
 *   | { type: 'calculate', operation: string, operands: number[], raw: string }} ParsedCommand
 */

/**
 * @param {unknown} raw linha lida do terminal
 * @returns {ParsedCommand}
 */
export function parseCommand(raw) {
  const line = typeof raw === 'string' ? raw : '';
  const trimmed = line.trim();

  if (trimmed === '') {
    return { type: 'empty', raw: line };
  }

  const [head, ...rest] = trimmed.split(/\s+/);
  const command = head.toLowerCase();

  if (EXIT_COMMANDS.includes(command)) {
    return { type: 'exit', raw: trimmed };
  }

  if (HELP_COMMANDS.includes(command)) {
    return { type: 'help', raw: trimmed };
  }

  const operation = OPERATION_ALIASES[command];

  if (!operation) {
    return { type: 'invalid', reason: 'unknown_command', command: head, raw: trimmed };
  }

  const expected = OPERATIONS[operation].arity;

  if (rest.length !== expected) {
    return {
      type: 'invalid',
      reason: 'invalid_arity',
      operation,
      expected,
      received: rest.length,
      raw: trimmed,
    };
  }

  const operands = [];

  for (const token of rest) {
    const value = parseOperand(token);

    if (value === null) {
      return { type: 'invalid', reason: 'invalid_operand', operation, operand: token, raw: trimmed };
    }

    operands.push(value);
  }

  return { type: 'calculate', operation, operands, raw: trimmed };
}
