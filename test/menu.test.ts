import { describe, expect, it } from 'vitest';

import {
  EXIT_OPTION,
  OPERATION_MENU,
  parseMenuChoice,
  renderMenu,
} from '../src/menu.js';
import { INVALID_MENU_OPTION } from '../src/messages.js';

describe('renderMenu', () => {
  it('apresenta adicao, subtracao, multiplicacao, divisao e saida', () => {
    const menu = renderMenu();

    expect(menu).toContain('1. Adição');
    expect(menu).toContain('2. Subtração');
    expect(menu).toContain('3. Multiplicação');
    expect(menu).toContain('4. Divisão');
    expect(menu).toContain(`${EXIT_OPTION}. Sair`);
  });
});

describe('parseMenuChoice', () => {
  it.each([
    ['1', 'add'],
    ['2', 'subtract'],
    ['3', 'multiply'],
    ['4', 'divide'],
  ])('mapeia a opcao %s na operacao %s', (raw, operation) => {
    const result = parseMenuChoice(raw);

    expect(result.ok).toBe(true);

    if (!result.ok || result.value.kind !== 'operation') {
      throw new Error(`Esperada operacao para a opcao ${raw}`);
    }

    expect(result.value.entry.operation).toBe(operation);
  });

  it('aceita a opcao de saida com espacos em redor', () => {
    expect(parseMenuChoice(' 5 ')).toEqual({
      ok: true,
      value: { kind: 'exit' },
    });
  });

  it.each([
    ['', 'vazio'],
    ['   ', 'apenas espacos'],
    ['0', 'zero'],
    ['6', 'fora do intervalo'],
    ['99', 'numero grande'],
    ['-1', 'negativo'],
    ['1.0', 'decimal'],
    ['add', 'texto'],
    ['sair', 'texto da opcao'],
  ])('rejeita a opcao %j (%s) com mensagem de erro', (raw) => {
    expect(parseMenuChoice(raw)).toEqual({
      ok: false,
      message: INVALID_MENU_OPTION,
    });
  });

  it('mantem opcoes de menu unicas e sequenciais', () => {
    const options = OPERATION_MENU.map((entry) => entry.option);

    expect(options).toEqual([1, 2, 3, 4]);
    expect(options).not.toContain(EXIT_OPTION);
  });
});
