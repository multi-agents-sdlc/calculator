import { describe, expect, it } from 'vitest';

import { runCalculator } from '../src/cli.js';
import {
  DIVISION_BY_ZERO,
  FIRST_OPERAND_PROMPT,
  INVALID_MENU_OPTION,
  INVALID_OPERAND,
  MENU_PROMPT,
  SECOND_OPERAND_PROMPT,
} from '../src/messages.js';
import { ScriptedIO } from './helpers/scripted-io.js';

const STACK_TRACE_PATTERN = /\n\s+at\s/;

function assertNoStackTrace(output: string): void {
  expect(output).not.toMatch(STACK_TRACE_PATTERN);
  expect(output).not.toContain('TypeError');
  expect(output).not.toContain('ReferenceError');
}

describe('runCalculator - fluxos validos', () => {
  it('apresenta o menu com todas as operacoes e saida', async () => {
    const io = new ScriptedIO(['5']);

    await runCalculator(io);

    expect(io.output).toContain('1. Adição');
    expect(io.output).toContain('4. Divisão');
    expect(io.output).toContain('5. Sair');
  });

  it.each([
    ['1', '2', '3', 'Adição: 2 + 3 = 5'],
    ['2', '10', '4', 'Subtração: 10 - 4 = 6'],
    ['3', '6', '7', 'Multiplicação: 6 × 7 = 42'],
    ['4', '9', '3', 'Divisão: 9 ÷ 3 = 3'],
  ])(
    'executa a operacao %s com os operandos %s e %s',
    async (option, left, right, expected) => {
      const io = new ScriptedIO([option, left, right, '5']);

      const outcome = await runCalculator(io);

      expect(outcome).toBe('exit');
      expect(io.output).toContain(expected);
      assertNoStackTrace(io.output);
    },
  );

  it('aceita operandos decimais com virgula', async () => {
    const io = new ScriptedIO(['1', '1,5', '2,25', '5']);

    await runCalculator(io);

    expect(io.output).toContain('Adição: 1.5 + 2.25 = 3.75');
  });

  it('termina sem erro quando o utilizador escolhe sair', async () => {
    const io = new ScriptedIO(['5']);

    await expect(runCalculator(io)).resolves.toBe('exit');
  });
});

describe('runCalculator - divisao por zero', () => {
  it('mostra erro claro e mantem a aplicacao disponivel', async () => {
    const io = new ScriptedIO(['4', '8', '0', '1', '1', '1', '5']);

    const outcome = await runCalculator(io);

    expect(outcome).toBe('exit');
    expect(io.output).toContain(DIVISION_BY_ZERO);

    // Depois do erro o menu volta a ser apresentado e a aplicacao continua util.
    const menus = io.transcript.filter((line) => line.includes('1. Adição'));
    expect(menus.length).toBe(2);
    expect(io.output).toContain('Adição: 1 + 1 = 2');
    assertNoStackTrace(io.output);
  });
});

describe('runCalculator - opcao de menu invalida', () => {
  it.each(['', 'x', '0', '9', '-3', 'abc'])(
    'rejeita a opcao %j, informa o erro e volta a mostrar o menu',
    async (invalidOption) => {
      const io = new ScriptedIO([invalidOption, '5']);

      const outcome = await runCalculator(io);

      expect(outcome).toBe('exit');
      expect(io.output).toContain(INVALID_MENU_OPTION);
      expect(io.transcript.filter((line) => line.includes('5. Sair')).length)
        .toBe(2);
      expect(io.transcript.filter((line) => line === MENU_PROMPT).length).toBe(2);
      assertNoStackTrace(io.output);
    },
  );
});

describe('runCalculator - operando invalido', () => {
  it('pede nova entrada sem terminar a aplicacao', async () => {
    const io = new ScriptedIO(['1', 'abc', '2', '3', '5']);

    const outcome = await runCalculator(io);

    expect(outcome).toBe('exit');
    expect(io.output).toContain(INVALID_OPERAND);
    expect(io.output).toContain('Adição: 2 + 3 = 5');
    // O prompt do primeiro operando e repetido apos a entrada invalida.
    expect(
      io.transcript.filter((line) => line === FIRST_OPERAND_PROMPT).length,
    ).toBe(2);
    assertNoStackTrace(io.output);
  });

  it('valida o segundo operando de forma independente', async () => {
    const io = new ScriptedIO(['3', '4', 'quatro', '5', '5']);

    const outcome = await runCalculator(io);

    expect(outcome).toBe('exit');
    expect(io.output).toContain(INVALID_OPERAND);
    expect(io.output).toContain('Multiplicação: 4 × 5 = 20');
    expect(
      io.transcript.filter((line) => line === SECOND_OPERAND_PROMPT).length,
    ).toBe(2);
    assertNoStackTrace(io.output);
  });

  it('recupera de varias entradas invalidas seguidas', async () => {
    const io = new ScriptedIO(['x', '4', 'oito', '8', 'zero', '0', '5']);

    const outcome = await runCalculator(io);

    expect(outcome).toBe('exit');
    expect(io.output).toContain(INVALID_MENU_OPTION);
    expect(io.output).toContain(INVALID_OPERAND);
    expect(io.output).toContain(DIVISION_BY_ZERO);
    assertNoStackTrace(io.output);
  });
});

describe('runCalculator - fim de entrada', () => {
  it('termina de forma controlada quando a entrada fecha no menu', async () => {
    const io = new ScriptedIO([]);

    await expect(runCalculator(io)).resolves.toBe('input-closed');
  });

  it('termina de forma controlada quando a entrada fecha nos operandos', async () => {
    const io = new ScriptedIO(['1', null]);

    await expect(runCalculator(io)).resolves.toBe('input-closed');
    assertNoStackTrace(io.output);
  });
});
