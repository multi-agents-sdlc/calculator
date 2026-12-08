import { OPERATIONS } from './calculator.js';

/** Comandos que encerram a aplicação. */
export const EXIT_COMMANDS = Object.freeze(['s', 'sair', 'q', 'quit', 'exit']);
/** Comandos que apresentam a ajuda. */
export const HELP_COMMANDS = Object.freeze(['h', 'help', 'ajuda', '?']);

export const MENU_PROMPT = 'Opção: ';
export const EXIT_MESSAGE = 'A encerrar a calculadora. Até breve!';
export const EOF_MESSAGE = 'Entrada terminada (EOF). A encerrar a calculadora.';

const EXAMPLE_HINT = 'Introduza o número de uma operação, "h" para ajuda ou "s" para sair.';

/**
 * @typedef {object} OperationChoice
 * @property {'ok' | 'empty' | 'not-a-number' | 'unknown'} status
 * @property {import('./calculator.js').Operation} [operation] Operação resolvida quando status === 'ok'.
 * @property {string} [message] Mensagem de erro pronta a apresentar.
 */

/**
 * Identifica um comando (saída/ajuda) a partir da linha introduzida.
 * Comparação sem distinção de maiúsculas/minúsculas e ignorando espaços.
 * @param {string} raw
 * @returns {'exit' | 'help' | null}
 */
export function parseCommand(raw) {
  const token = String(raw ?? '').trim().toLowerCase();
  if (token === '') {
    return null;
  }
  if (EXIT_COMMANDS.includes(token)) {
    return 'exit';
  }
  if (HELP_COMMANDS.includes(token)) {
    return 'help';
  }
  return null;
}

/**
 * Converte a linha introduzida no menu numa operação da lista.
 * Distingue entrada vazia, entrada não numérica e número inexistente,
 * para que a sessão possa explicar o erro sem terminar.
 * @param {string} raw
 * @param {readonly import('./calculator.js').Operation[]} [operations]
 * @returns {OperationChoice}
 */
export function parseOperationChoice(raw = '', operations = OPERATIONS) {
  const token = String(raw ?? '').trim();

  if (token === '') {
    return {
      status: 'empty',
      message: `Entrada vazia. ${EXAMPLE_HINT}`,
    };
  }

  if (!/^\d+$/.test(token)) {
    return {
      status: 'not-a-number',
      message: `Opção inválida: "${token}". ${EXAMPLE_HINT}`,
    };
  }

  const index = Number.parseInt(token, 10) - 1;
  const operation = operations[index];

  if (!operation) {
    return {
      status: 'unknown',
      message: `Opção inexistente: ${token}. Escolha um número entre 1 e ${operations.length}.`,
    };
  }

  return { status: 'ok', operation };
}

/**
 * @typedef {object} ParsedOperand
 * @property {boolean} ok
 * @property {number} [value] Valor numérico quando ok === true.
 * @property {string} [message] Mensagem de erro quando ok === false.
 */

/**
 * Valida e converte um operando introduzido pelo utilizador.
 * Aceita inteiros, decimais com ponto ou vírgula e sinal opcional.
 * @param {string} raw
 * @returns {ParsedOperand}
 */
export function parseOperand(raw) {
  const token = String(raw ?? '').trim();

  if (token === '') {
    return {
      ok: false,
      message: 'Erro: operando vazio. Introduza um número (ex.: 12, 3.5 ou -7).',
    };
  }

  const normalized = token.replace(',', '.');
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(normalized)) {
    return {
      ok: false,
      message: `Erro: "${token}" não é um número válido. Introduza um número (ex.: 12, 3.5 ou -7).`,
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    return {
      ok: false,
      message: `Erro: "${token}" está fora do intervalo de números suportado.`,
    };
  }

  return { ok: true, value };
}

/**
 * Desenha o menu numerado com operações e comandos.
 * @param {readonly import('./calculator.js').Operation[]} [operations]
 * @returns {string}
 */
export function renderMenu(operations = OPERATIONS) {
  const lines = ['', '=== Calculadora ===', 'Operações disponíveis:'];

  operations.forEach((operation, index) => {
    lines.push(`  ${index + 1} - ${operation.label} (${operation.symbol})`);
  });

  lines.push('Comandos:');
  lines.push('  h - ajuda');
  lines.push('  s - sair');
  lines.push('');

  return `${lines.join('\n')}\n`;
}

/**
 * Texto de ajuda com operações, comandos e forma de sair.
 * @param {readonly import('./calculator.js').Operation[]} [operations]
 * @returns {string}
 */
export function renderHelp(operations = OPERATIONS) {
  const lines = ['', '=== Ajuda ==='];
  lines.push('Escolha o número da operação pretendida e introduza os operandos pedidos.');
  lines.push('Operações disponíveis:');

  operations.forEach((operation, index) => {
    lines.push(`  ${index + 1} - ${operation.label} (${operation.symbol})`);
  });

  lines.push('Comandos disponíveis:');
  lines.push('  h, help, ajuda - apresenta esta ajuda');
  lines.push('  s, sair, q     - encerra a aplicação');
  lines.push('Notas:');
  lines.push('  - Os operandos podem ser inteiros ou decimais (ex.: 12, 3.5, -7, 2,5).');
  lines.push('  - Após cada cálculo a sessão regressa ao menu.');
  lines.push('  - Se a entrada padrão terminar (EOF), a aplicação encerra de forma controlada.');
  lines.push('');

  return `${lines.join('\n')}\n`;
}
