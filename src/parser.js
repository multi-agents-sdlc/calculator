import { OPERATIONS, buildOperationIndex } from './operations.js';

/** Comandos que reimprimem o menu principal. */
export const HELP_COMMANDS = Object.freeze(['ajuda', 'help', '?']);

/** Comandos que encerram a sessão. */
export const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit']);

const OPERATION_INDEX = buildOperationIndex(OPERATIONS);

/** Números inteiros ou decimais, com ponto ou vírgula e sinal opcional. */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/**
 * Converte um token em número, aceitando `,` ou `.` como separador decimal.
 *
 * @param {string} token
 * @returns {number | null} O valor, ou `null` quando o token não é numérico.
 */
export function parseNumber(token) {
  if (typeof token !== 'string' || !NUMBER_PATTERN.test(token)) {
    return null;
  }
  const value = Number(token.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * Classifica uma linha submetida pelo utilizador.
 *
 * Devolve sempre um objeto com `type` estável, o que permite à camada de
 * apresentação decidir a mensagem e manter a sessão ativa sem exceções.
 *
 * Tipos possíveis:
 * - `empty`: linha vazia ou apenas espaços.
 * - `help`: pedido do menu principal.
 * - `exit`: pedido de encerramento.
 * - `operation`: operação válida com operandos já convertidos.
 * - `unknown`: comando desconhecido.
 * - `invalidArity`: número de operandos diferente do esperado.
 * - `invalidOperand`: operando não numérico.
 * - `invalid`: comando reconhecido mas mal utilizado.
 *
 * @param {string} rawInput
 * @returns {object}
 */
export function parseInput(rawInput) {
  const input = typeof rawInput === 'string' ? rawInput : '';
  const trimmed = input.trim();
  if (trimmed === '') {
    return { type: 'empty', input };
  }

  const [head, ...rest] = trimmed.split(/\s+/);
  const command = head.toLowerCase();

  if (HELP_COMMANDS.includes(command)) {
    if (rest.length > 0) {
      return {
        type: 'invalid',
        input: trimmed,
        reason: `O comando "${head}" não aceita argumentos.`,
      };
    }
    return { type: 'help', input: trimmed };
  }

  if (EXIT_COMMANDS.includes(command)) {
    if (rest.length > 0) {
      return {
        type: 'invalid',
        input: trimmed,
        reason: `O comando "${head}" não aceita argumentos.`,
      };
    }
    return { type: 'exit', input: trimmed };
  }

  const operation = OPERATION_INDEX.get(command);
  if (!operation) {
    return { type: 'unknown', input: trimmed, command: head };
  }

  if (rest.length !== operation.arity) {
    return {
      type: 'invalidArity',
      input: trimmed,
      operation,
      expected: operation.arity,
      provided: rest.length,
    };
  }

  const operands = [];
  for (const token of rest) {
    const value = parseNumber(token);
    if (value === null) {
      return { type: 'invalidOperand', input: trimmed, operation, operand: token };
    }
    operands.push(value);
  }

  return { type: 'operation', input: trimmed, operation, operands };
}
