import { describe, expect, it } from 'vitest';
import { CalculatorError, tokenize } from '../src/index.js';

function tokenizeError(expression: string): CalculatorError {
  try {
    tokenize(expression);
    throw new Error(`esperava um erro de tokenização para "${expression}"`);
  } catch (error) {
    if (error instanceof CalculatorError) {
      return error;
    }
    throw error;
  }
}

describe('tokenize', () => {
  it('devolve tokens posicionados para expressões válidas', () => {
    expect(tokenize('7 + 3')).toEqual([
      { type: 'number', value: 7, raw: '7', position: 0 },
      { type: 'operator', value: '+', position: 2 },
      { type: 'number', value: 3, raw: '3', position: 4 },
    ]);
  });

  it('ignora espaços sem alterar as posições originais', () => {
    expect(tokenize(' 7+3 ')).toEqual([
      { type: 'number', value: 7, raw: '7', position: 1 },
      { type: 'operator', value: '+', position: 2 },
      { type: 'number', value: 3, raw: '3', position: 3 },
    ]);
  });

  it('reconhece decimais', () => {
    expect(tokenize('1.5*2')).toEqual([
      { type: 'number', value: 1.5, raw: '1.5', position: 0 },
      { type: 'operator', value: '*', position: 3 },
      { type: 'number', value: 2, raw: '2', position: 4 },
    ]);
  });

  it('sinaliza UNKNOWN_OPERATOR com símbolo e posição', () => {
    const error = tokenizeError('5 $ 3');
    expect(error.code).toBe('UNKNOWN_OPERATOR');
    expect(error.symbol).toBe('$');
    expect(error.position).toBe(2);
    expect(error.message).toBe(
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
    );
  });

  it('sinaliza INVALID_NUMBER para letras', () => {
    const error = tokenizeError('abc + 2');
    expect(error.code).toBe('INVALID_NUMBER');
    expect(error.position).toBe(0);
    expect(error.message).toBe('Entrada inválida: introduza apenas números');
  });

  it('sinaliza INVALID_NUMBER para números malformados', () => {
    expect(tokenizeError('1.2.3').code).toBe('INVALID_NUMBER');
    expect(tokenizeError('.5').code).toBe('INVALID_NUMBER');
  });
});
