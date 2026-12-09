/**
 * Sessão da calculadora: máquina de estados independente de stdin/stdout.
 *
 * A sessão recebe linhas já lidas do utilizador e escreve mensagens através de
 * uma função `write` injetada. Assim é possível testar todos os fluxos
 * (sucesso, entrada inválida, divisão por zero, saída) sem tocar na consola.
 */

import { DivisionByZeroError, OPERATIONS, applyOperation } from './operations.js';

const STATE_MENU = 'menu';
const STATE_FIRST_OPERAND = 'first-operand';
const STATE_SECOND_OPERAND = 'second-operand';

/** Opção de menu que termina a aplicação. */
export const EXIT_OPTION = '5';

/** Opções apresentadas no menu, pela ordem em que aparecem. */
export const MENU_ITEMS = Object.freeze([
  Object.freeze({ option: '1', operation: OPERATIONS.ADDITION, label: 'Adição' }),
  Object.freeze({ option: '2', operation: OPERATIONS.SUBTRACTION, label: 'Subtração' }),
  Object.freeze({ option: '3', operation: OPERATIONS.MULTIPLICATION, label: 'Multiplicação' }),
  Object.freeze({ option: '4', operation: OPERATIONS.DIVISION, label: 'Divisão' }),
  Object.freeze({ option: EXIT_OPTION, operation: null, label: 'Sair' }),
]);

/** Regex para valores numéricos, aceitando `,` ou `.` como separador decimal. */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Texto do menu.
 *
 * @returns {string}
 */
export function menuText() {
  const options = MENU_ITEMS.map((item) => `  ${item.option}) ${item.label}`).join('\n');
  return `Calculadora\n${options}\n`;
}

/**
 * Converte a entrada do utilizador num número, ou `null` se for inválida.
 *
 * @param {string} raw
 * @returns {number | null}
 */
export function parseOperand(raw) {
  const value = String(raw ?? '').trim();
  if (value === '' || !NUMBER_PATTERN.test(value)) {
    return null;
  }
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Formata um resultado para apresentação.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatResult(value) {
  return String(value === 0 ? 0 : value);
}

/**
 * Cria uma sessão da calculadora.
 *
 * @param {{ write?: (text: string) => void }} [options]
 */
export function createSession({ write = () => {} } = {}) {
  let state = STATE_MENU;
  let operation = null;
  let firstOperand = 0;
  let exited = false;

  function prompt() {
    if (state === STATE_MENU) {
      write('Opção: ');
      return;
    }
    write(state === STATE_FIRST_OPERAND ? 'Primeiro número: ' : 'Segundo número: ');
  }

  function backToMenu() {
    state = STATE_MENU;
    operation = null;
    firstOperand = 0;
  }

  function rejectInvalidOperand(raw) {
    const shown = String(raw ?? '').trim();
    write(
      `Erro: "${shown}" não é um número válido. Introduz um valor numérico (ex.: 2, -3.5).\n`,
    );
    prompt();
  }

  function handleMenu(raw) {
    if (raw === EXIT_OPTION) {
      exited = true;
      write('A encerrar a calculadora. Até breve!\n');
      return;
    }

    const item = MENU_ITEMS.find((entry) => entry.option === raw);
    if (!item || !item.operation) {
      write(`Erro: opção "${raw}" inválida. Escolhe uma opção entre 1 e ${EXIT_OPTION}.\n`);
      write(menuText());
      prompt();
      return;
    }

    operation = item.operation;
    state = STATE_FIRST_OPERAND;
    write(`${item.label}\n`);
    prompt();
  }

  function handleFirstOperand(raw) {
    const operand = parseOperand(raw);
    if (operand === null) {
      rejectInvalidOperand(raw);
      return;
    }
    firstOperand = operand;
    state = STATE_SECOND_OPERAND;
    prompt();
  }

  function handleSecondOperand(raw) {
    const secondOperand = parseOperand(raw);
    if (secondOperand === null) {
      rejectInvalidOperand(raw);
      return;
    }

    const pendingOperation = operation;
    const first = firstOperand;
    backToMenu();

    try {
      const result = applyOperation(pendingOperation, first, secondOperand);
      write(`Resultado: ${formatResult(result)}\n`);
    } catch (error) {
      if (error instanceof DivisionByZeroError) {
        write('Erro: não é possível dividir por zero. Tenta outra operação.\n');
      } else {
        write('Erro: não foi possível calcular o resultado. Tenta outra operação.\n');
      }
    }

    write(menuText());
    prompt();
  }

  return {
    /** Escreve o menu inicial e o primeiro prompt. */
    start() {
      if (exited) {
        return;
      }
      state = STATE_MENU;
      write(menuText());
      prompt();
    },

    /**
     * Processa uma linha introduzida pelo utilizador.
     *
     * @param {string} line
     * @returns {{ status: 'running' | 'exited' }}
     */
    submit(line) {
      if (exited) {
        return { status: 'exited' };
      }

      const raw = String(line ?? '').trim();

      switch (state) {
        case STATE_FIRST_OPERAND:
          handleFirstOperand(raw);
          break;
        case STATE_SECOND_OPERAND:
          handleSecondOperand(raw);
          break;
        default:
          handleMenu(raw);
      }

      return { status: exited ? 'exited' : 'running' };
    },

    /** Estado atual, exposto sobretudo para testes e diagnóstico. */
    get currentState() {
      return state;
    },

    get hasExited() {
      return exited;
    },
  };
}
