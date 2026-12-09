import { describe, expect, it } from 'vitest';

import { INVALID_OPERAND } from '../src/messages.js';
import { parseOperand } from '../src/validation.js';

describe('parseOperand', () => {
  it('aceita inteiros', () => {
    expect(parseOperand('42')).toEqual({ ok: true, value: 42 });
    expect(parseOperand('0')).toEqual({ ok: true, value: 0 });
  });

  it('ignora espacos em redor', () => {
    expect(parseOperand('  7  ')).toEqual({ ok: true, value: 7 });
  });

  it('aceita numeros negativos e com sinal explicito', () => {
    expect(parseOperand('-7')).toEqual({ ok: true, value: -7 });
    expect(parseOperand('+2')).toEqual({ ok: true, value: 2 });
  });

  it('aceita decimais com ponto e com virgula', () => {
    expect(parseOperand('3.5')).toEqual({ ok: true, value: 3.5 });
    expect(parseOperand('3,5')).toEqual({ ok: true, value: 3.5 });
    expect(parseOperand('.5')).toEqual({ ok: true, value: 0.5 });
    expect(parseOperand(',5')).toEqual({ ok: true, value: 0.5 });
  });

  it.each([
    ['', 'vazio'],
    ['   ', 'apenas espacos'],
    ['abc', 'texto'],
    ['12abc', 'texto colado a numero'],
    ['1 2', 'espaco interno'],
    ['1,2,3', 'multiplos separadores'],
    ['1.2.3', 'multiplos pontos'],
    ['1e3', 'notacao cientifica'],
    ['0x10', 'hexadecimal'],
    ['--5', 'sinal duplicado'],
    ['NaN', 'NaN textual'],
    ['Infinity', 'infinito textual'],
  ])('rejeita %j (%s) com mensagem compreensivel', (input) => {
    const result = parseOperand(input);

    expect(result).toEqual({ ok: false, message: INVALID_OPERAND });
  });

  it('rejeita numeros que transbordam para infinito', () => {
    const huge = '9'.repeat(400);

    expect(parseOperand(huge)).toEqual({ ok: false, message: INVALID_OPERAND });
  });

  it('devolve sempre uma mensagem textual em caso de erro', () => {
    const result = parseOperand('abc');

    if (result.ok) {
      throw new Error('Esperado erro de validacao');
    }

    expect(result.message.length).toBeGreaterThan(0);
    expect(result.message).not.toMatch(/\bat\s+\w+/);
  });
});
