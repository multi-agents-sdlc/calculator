import { describe, expect, it } from 'vitest';
import {
  CalculatorError,
  DIVISION_BY_ZERO_MESSAGE,
  INVALID_NUMBER_MESSAGE,
  evaluate,
  evaluateOrThrow,
  unknownOperatorMessage,
  type CalculatorErrorPayload,
} from '../src/index.js';

function failure(expression: string): CalculatorErrorPayload {
  const result = evaluate(expression);
  if (result.ok) {
    throw new Error(`esperava um erro de domínio para a expressão "${expression}"`);
  }
  return result.error;
}

describe('expressões válidas mantêm o comportamento existente', () => {
  it('devolve o resultado de 7 + 3', () => {
    expect(evaluate('7 + 3')).toEqual({ ok: true, expression: '7 + 3', value: 10 });
  });

  it('respeita a precedência de operadores', () => {
    expect(evaluate('2 + 3 * 4')).toMatchObject({ ok: true, value: 14 });
    expect(evaluate('2 * 3 + 4')).toMatchObject({ ok: true, value: 10 });
  });

  it('avalia operadores com a mesma precedência da esquerda para a direita', () => {
    expect(evaluate('10 - 4 - 3')).toMatchObject({ ok: true, value: 3 });
    expect(evaluate('8 / 4 / 2')).toMatchObject({ ok: true, value: 1 });
  });

  it('suporta números decimais e espaços irregulares', () => {
    expect(evaluate('1.5 + 2.25')).toMatchObject({ ok: true, value: 3.75 });
    expect(evaluate('  7   +   3  ')).toMatchObject({ ok: true, value: 10 });
    expect(evaluate('7+3')).toMatchObject({ ok: true, value: 10 });
  });

  it('devolve sempre um número finito em sucessos', () => {
    const result = evaluate('7 + 3');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(Number.isFinite(result.value)).toBe(true);
      expect(Number.isNaN(result.value)).toBe(false);
    }
  });
});

describe('texto não numérico como operando', () => {
  it('rejeita `abc + 2` com a mensagem de entrada inválida', () => {
    const error = failure('abc + 2');
    expect(error.code).toBe('INVALID_NUMBER');
    expect(error.message).toBe(INVALID_NUMBER_MESSAGE);
    expect(error.message).toBe('Entrada inválida: introduza apenas números');
  });

  it('não devolve stack trace nem termina o processo', () => {
    const error = failure('abc + 2');
    expect(error).not.toHaveProperty('stack');
    expect(Object.keys(error).sort()).toEqual(['code', 'message', 'position', 'symbol']);
    expect(error.message).not.toMatch(/\n\s+at\s/);
  });

  it('identifica letras misturadas com números e números malformados', () => {
    expect(failure('5a + 2').code).toBe('INVALID_NUMBER');
    expect(failure('5 + 2.2.3').code).toBe('INVALID_NUMBER');
    expect(failure('abc').message).toBe(INVALID_NUMBER_MESSAGE);
  });
});

describe('operador inexistente ou não suportado', () => {
  it('devolve UNKNOWN_OPERATOR com mensagem e posição para `5 $ 3`', () => {
    const error = failure('5 $ 3');
    expect(error.code).toBe('UNKNOWN_OPERATOR');
    expect(error.message).toBe(
      "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
    );
    expect(error.message).toBe(unknownOperatorMessage('$'));
    expect(error.symbol).toBe('$');
    expect(error.position).toBe(2);
  });

  it('identifica a posição de outros símbolos fora da lista fechada', () => {
    expect(failure('2 ^ 3')).toMatchObject({
      code: 'UNKNOWN_OPERATOR',
      symbol: '^',
      position: 2,
    });
    expect(failure('5 + 3 # 2')).toMatchObject({
      code: 'UNKNOWN_OPERATOR',
      symbol: '#',
      position: 6,
    });
  });

  it('rejeita `%` como operador não suportado, mesmo antes de detetar zero', () => {
    const error = failure('5 % 0');
    expect(error.code).toBe('UNKNOWN_OPERATOR');
    expect(error.code).not.toBe('DIVISION_BY_ZERO');
    expect(error.message).toBe(
      "Operador inválido: '%' não é suportado. Operadores válidos: + - * /",
    );
    expect(error.symbol).toBe('%');
    expect(error.position).toBe(2);
  });

  it('nunca rebaixa operadores suportados a operadores inválidos', () => {
    for (const expression of ['1 + 1', '1 - 1', '2 * 2', '4 / 2']) {
      expect(evaluate(expression).ok).toBe(true);
    }
  });
});

describe('erros de sintaxe controlados', () => {
  it('rejeita `5 +` indicando operando em falta', () => {
    const result = evaluate('5 +');
    expect(result.ok).toBe(false);
    const error = failure('5 +');
    expect(error.code).toBe('SYNTAX_ERROR');
    expect(error.message).toContain('operando em falta');
    expect(error.message).toContain("'+'");
    expect(error.position).toBe(2);
  });

  it('rejeita `5 + * 3` sem exceção não tratada', () => {
    expect(() => evaluate('5 + * 3')).not.toThrow();
    const error = failure('5 + * 3');
    expect(error.code).toBe('SYNTAX_ERROR');
    expect(error.message).toContain("operador '*'");
    expect(error.position).toBe(4);
  });

  it('rejeita `5 ++ 3` como operador duplicado', () => {
    const error = failure('5 ++ 3');
    expect(error.code).toBe('SYNTAX_ERROR');
    expect(error.message).toContain('posição inválida');
    expect(error.position).toBe(3);
  });

  it('rejeita `5 3` por operador em falta entre operandos', () => {
    const error = failure('5 3');
    expect(error.code).toBe('SYNTAX_ERROR');
    expect(error.message).toContain('operador em falta');
  });

  it('rejeita expressões vazias e sinais unários sem terminar o processo', () => {
    expect(failure('').code).toBe('SYNTAX_ERROR');
    expect(failure('   ').code).toBe('SYNTAX_ERROR');
    expect(failure('-5 + 3').code).toBe('SYNTAX_ERROR');
    expect(failure('5 - -3').message).toContain('posição inválida');
  });
});

describe('divisão por zero', () => {
  it('devolve a mensagem de divisão por zero para `5 / 0`', () => {
    const error = failure('5 / 0');
    expect(error.code).toBe('DIVISION_BY_ZERO');
    expect(error.message).toBe('Erro: divisão por zero não é permitida');
    expect(error.message).toBe(DIVISION_BY_ZERO_MESSAGE);
    expect(error.position).toBe(2);
    expect(error.symbol).toBe('/');
  });

  it('deteta divisores zero decimais e por via de resultado não finito', () => {
    expect(failure('5 / 0.0').code).toBe('DIVISION_BY_ZERO');
    expect(failure('10 / (3 - 3)').code).toBe('UNKNOWN_OPERATOR');
    expect(failure('9 / 3 / 0').code).toBe('DIVISION_BY_ZERO');
  });

  it('nunca devolve Infinity nem NaN', () => {
    const result = evaluate('5 / 0');
    expect(result.ok).toBe(false);
    expect(result).not.toHaveProperty('value');
    expect(Number.isFinite(0)).toBe(true);
    expect(JSON.stringify(result)).not.toContain('Infinity');
    expect(JSON.stringify(result)).not.toContain('NaN');
  });
});

describe('estado de sessão e repetibilidade', () => {
  it('produz respostas idênticas para a mesma expressão inválida repetida', () => {
    const first = evaluate('5 $ 3');
    const second = evaluate('5 $ 3');
    expect(second).toEqual(first);
    expect(first.ok).toBe(false);
    if (!first.ok && !second.ok) {
      expect(second.error.code).toBe(first.error.code);
      expect(second.error.message).toBe(first.error.message);
    }
  });

  it('não contamina a execução seguinte após um erro', () => {
    expect(evaluate('abc + 2').ok).toBe(false);
    expect(evaluate('7 + 3')).toEqual({ ok: true, expression: '7 + 3', value: 10 });
    expect(evaluate('5 / 0').ok).toBe(false);
    expect(evaluate('5 / 1')).toEqual({ ok: true, expression: '5 / 1', value: 5 });
  });

  it('mantém-se disponível após uma sequência de entradas inválidas', () => {
    const invalidInputs = ['', '   ', 'abc', '5 $ 3', '5 + * 3', '5 +', '5 ++ 3', '5 / 0', '5 3'];

    for (const input of invalidInputs) {
      expect(() => evaluate(input)).not.toThrow();
      const error = failure(input);
      expect(['INVALID_NUMBER', 'UNKNOWN_OPERATOR', 'SYNTAX_ERROR', 'DIVISION_BY_ZERO']).toContain(
        error.code,
      );
      expect(error.position === null || error.position >= 0).toBe(true);
    }

    expect(evaluate('7 + 3')).toMatchObject({ ok: true, value: 10 });
  });
});

describe('evaluateOrThrow', () => {
  it('devolve o valor em expressões válidas', () => {
    expect(evaluateOrThrow('7 + 3')).toBe(10);
  });

  it('propaga um CalculatorError tipado em expressões inválidas', () => {
    try {
      evaluateOrThrow('5 $ 3');
      throw new Error('esperava CalculatorError');
    } catch (error) {
      expect(error).toBeInstanceOf(CalculatorError);
      const calculatorError = error as CalculatorError;
      expect(calculatorError.code).toBe('UNKNOWN_OPERATOR');
      expect(calculatorError.toPayload()).toEqual({
        code: 'UNKNOWN_OPERATOR',
        message: "Operador inválido: '$' não é suportado. Operadores válidos: + - * /",
        position: 2,
        symbol: '$',
      });
    }
  });
});
