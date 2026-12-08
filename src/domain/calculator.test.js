import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CalculatorError,
  DECIMAL_PRECISION,
  DivisionByZeroError,
  InvalidOperandError,
  InvalidOperatorError,
  OPERATORS,
  calculate,
  evaluate,
  formatDecimal,
  resolveOperator,
} from './calculator.js';

/**
 * Executa uma operação e valida o valor formatado.
 * A mensagem de falha identifica sempre a operação e os operandos para que uma
 * regressão seja localizável a partir do output da suíte.
 */
function assertOperation(operator, operandA, operandB, expected, options) {
  const label = `[${operator}] "${String(operandA)}" , "${String(operandB)}"`;
  const result = calculate(operandA, operandB, operator, options);

  assert.equal(
    result.ok,
    true,
    `${label}: esperado o resultado "${expected}", mas a operação falhou com ${JSON.stringify(
      result.ok === false ? result.error : null,
    )}`,
  );
  assert.equal(
    result.value,
    expected,
    `${label}: esperado "${expected}", obtido "${result.value}"`,
  );

  return result;
}

/** Valida que uma operação falha com o código de erro esperado e sem valor. */
function assertFailure(operator, operandA, operandB, expectedCode, options) {
  const label = `[${operator}] "${String(operandA)}" , "${String(operandB)}"`;
  const result = calculate(operandA, operandB, operator, options);

  assert.equal(result.ok, false, `${label}: esperado erro ${expectedCode}, obtido resultado`);
  assert.equal(
    result.error.code,
    expectedCode,
    `${label}: esperado código ${expectedCode}, obtido ${result.error.code}`,
  );
  assert.equal('value' in result, false, `${label}: nenhum valor numérico deve ser devolvido`);
  assert.equal(
    'numericValue' in result,
    false,
    `${label}: nenhum valor numérico deve ser devolvido`,
  );

  return result;
}

describe('adição (+)', () => {
  const cases = [
    { a: 2, b: 3, expected: '5', kind: 'inteiros' },
    { a: '10', b: '32', expected: '42', kind: 'inteiros em texto' },
    { a: '1.5', b: '2.25', expected: '3.75', kind: 'decimais' },
    { a: 0.5, b: 0.25, expected: '0.75', kind: 'decimais numéricos' },
    { a: -3, b: 5, expected: '2', kind: 'negativo + positivo' },
    { a: 5, b: -3, expected: '2', kind: 'positivo + negativo' },
    { a: '-7.25', b: '-2.75', expected: '-10', kind: 'dois negativos' },
    { a: 0, b: 0, expected: '0', kind: 'zero + zero' },
    { a: '7', b: '0', expected: '7', kind: 'elemento neutro' },
    { a: '-0', b: '0', expected: '0', kind: 'zero negativo' },
  ];

  for (const { a, b, expected, kind } of cases) {
    it(`soma ${kind}: ${a} + ${b} = ${expected}`, () => {
      assertOperation('+', a, b, expected);
    });
  }
});

describe('subtração (-)', () => {
  const cases = [
    { a: '7.5', b: '2.5', expected: '5', kind: 'decimais que dão inteiro' },
    { a: 10, b: 3, expected: '7', kind: 'inteiros' },
    { a: '4.75', b: '1.25', expected: '3.5', kind: 'decimais' },
    { a: 3, b: 5, expected: '-2', kind: 'resultado negativo' },
    { a: '-3', b: '5', expected: '-8', kind: 'negativo - positivo' },
    { a: '-3', b: '-5', expected: '2', kind: 'negativo - negativo' },
    { a: 5, b: 5, expected: '0', kind: 'zero como resultado' },
    { a: 0, b: 0, expected: '0', kind: 'zero - zero' },
    { a: 0, b: '2.5', expected: '-2.5', kind: 'zero - decimal' },
  ];

  for (const { a, b, expected, kind } of cases) {
    it(`subtrai ${kind}: ${a} - ${b} = ${expected}`, () => {
      assertOperation('-', a, b, expected);
    });
  }
});

describe('multiplicação (×)', () => {
  const cases = [
    { a: '1.5', b: '4', expected: '6', kind: 'decimal por inteiro' },
    { a: 6, b: 7, expected: '42', kind: 'inteiros' },
    { a: '-2.5', b: '-4', expected: '10', kind: 'dois negativos' },
    { a: '2.5', b: '-4', expected: '-10', kind: 'decimal por negativo' },
    { a: -1.5, b: 4, expected: '-6', kind: 'resultado negativo' },
    { a: 0, b: 7, expected: '0', kind: 'zero à esquerda' },
    { a: '9.5', b: '0', expected: '0', kind: 'zero à direita' },
    { a: 0, b: 0, expected: '0', kind: 'zero × zero' },
    { a: '1.5', b: '1.5', expected: '2.25', kind: 'dois decimais' },
  ];

  for (const { a, b, expected, kind } of cases) {
    it(`multiplica ${kind}: ${a} × ${b} = ${expected}`, () => {
      assertOperation('×', a, b, expected);
    });
  }
});

describe('divisão (÷)', () => {
  const cases = [
    { a: 9, b: 2, expected: '4.5', kind: 'resultado decimal' },
    { a: 8, b: 2, expected: '4', kind: 'resultado inteiro' },
    { a: '10.5', b: '2.5', expected: '4.2', kind: 'decimais' },
    { a: -9, b: 2, expected: '-4.5', kind: 'negativo por positivo' },
    { a: '-6', b: '-3', expected: '2', kind: 'dois negativos' },
    { a: 0, b: 5, expected: '0', kind: 'zero dividido' },
    { a: '7.5', b: '2.5', expected: '3', kind: 'decimais que dão inteiro' },
    { a: '0.1', b: '0.4', expected: '0.25', kind: 'decimais menores que 1' },
  ];

  for (const { a, b, expected, kind } of cases) {
    it(`divide ${kind}: ${a} ÷ ${b} = ${expected}`, () => {
      assertOperation('÷', a, b, expected);
    });
  }
});

describe('precisão decimal', () => {
  it('0.1 + 0.2 é exatamente 0.3 (sem artefactos de vírgula flutuante)', () => {
    assertOperation('+', 0.1, 0.2, '0.3');
    assert.notEqual(
      calculate(0.1, 0.2, '+').value,
      '0.30000000000000004',
      '[+] 0.1 + 0.2: não deve reproduzir o artefacto de vírgula flutuante',
    );
  });

  it('0.3 - 0.1 é exatamente 0.2', () => {
    assertOperation('-', 0.3, 0.1, '0.2');
  });

  it('0.1 × 0.2 é exatamente 0.02', () => {
    assertOperation('×', 0.1, 0.2, '0.02');
  });

  it('0.1 + 0.7 é exatamente 0.8', () => {
    assertOperation('+', 0.1, 0.7, '0.8');
  });

  it(`1 ÷ 3 é arredondado a ${DECIMAL_PRECISION} casas decimais`, () => {
    const result = assertOperation('÷', 1, 3, '0.3333333333');
    assert.equal(
      result.value.split('.')[1].length,
      DECIMAL_PRECISION,
      '[÷] 1 ÷ 3: o número de casas decimais deve respeitar a precisão do produto',
    );
    assert.equal(result.precision, DECIMAL_PRECISION);
  });

  it('2 ÷ 3 arredonda meia unidade para cima na última casa decimal', () => {
    assertOperation('÷', 2, 3, '0.6666666667');
  });

  it('1 ÷ 8 não acrescenta casas decimais supérfluas', () => {
    assertOperation('÷', 1, 8, '0.125');
  });

  it('respeita uma precisão explícita diferente da predefinida', () => {
    assertOperation('÷', 1, 3, '0.3333', { precision: 4 });
    assertOperation('÷', 1, 6, '0.1667', { precision: 4 });
  });

  it('rejeita precisões inválidas', () => {
    assert.throws(() => evaluate(1, 3, '÷', { precision: -1 }), RangeError);
    assert.throws(() => evaluate(1, 3, '÷', { precision: 1.5 }), RangeError);
  });
});

describe('formatação do resultado', () => {
  const cases = [
    { a: '4.0', b: '0', operator: '+', expected: '4', reason: 'inteiro com casa decimal zero' },
    { a: '2.5', b: '1.5', operator: '+', expected: '4', reason: 'soma de decimais inteira' },
    { a: '8', b: '2', operator: '÷', expected: '4', reason: 'divisão exata' },
    { a: '1.50', b: '2', operator: '×', expected: '3', reason: 'zeros à direita no operando' },
    { a: '-6', b: '2', operator: '÷', expected: '-3', reason: 'inteiro negativo' },
    { a: '0.50', b: '0.50', operator: '×', expected: '0.25', reason: 'decimal menor que 1' },
  ];

  for (const { a, b, operator, expected, reason } of cases) {
    it(`apresenta ${reason}: ${a} ${operator} ${b} = "${expected}"`, () => {
      assertOperation(operator, a, b, expected);
    });
  }

  it('nunca usa notação científica em resultados muito grandes', () => {
    const result = assertOperation('+', 1e20, 1, '100000000000000000001');
    assert.equal(result.value.includes('e'), false);
    assert.equal(result.value.includes('E'), false);
  });

  it('formata diretamente valores decimais canónicos', () => {
    assert.equal(formatDecimal({ coefficient: 40n, scale: 1 }), '4', '40/10 deve ser "4"');
    assert.equal(formatDecimal({ coefficient: -40n, scale: 1 }), '-4', '-40/10 deve ser "-4"');
    assert.equal(formatDecimal({ coefficient: 4n, scale: 1 }), '0.4', '4/10 deve ser "0.4"');
    assert.equal(formatDecimal({ coefficient: 25n, scale: 2 }), '0.25', '25/100 deve ser "0.25"');
    assert.equal(formatDecimal({ coefficient: 0n, scale: 3 }), '0', 'zero normalizado');
  });
});

describe('erros de domínio', () => {
  describe('divisão por zero', () => {
    for (const divisor of [0, '0', '0.0', '-0', ' 0 ']) {
      it(`devolve o erro "Divisão por zero" para divisor ${JSON.stringify(divisor)}`, () => {
        const result = assertFailure('÷', 9, divisor, 'DIVISION_BY_ZERO');
        assert.equal(result.error.message, 'Divisão por zero');
        assert.equal(result.error.operand, undefined);
      });
    }

    it('não calcula 0 ÷ 0 e devolve o mesmo erro tipado', () => {
      assertFailure('÷', 0, 0, 'DIVISION_BY_ZERO');
    });

    it('lança DivisionByZeroError em evaluate e não devolve valor', () => {
      assert.throws(
        () => evaluate(5, 0, '÷'),
        (error) => {
          assert.ok(error instanceof DivisionByZeroError, 'esperado DivisionByZeroError');
          assert.ok(error instanceof CalculatorError, 'esperado CalculatorError');
          assert.equal(error.code, 'DIVISION_BY_ZERO');
          assert.equal(error.message, 'Divisão por zero');
          assert.equal('value' in error, false);
          return true;
        },
      );
    });
  });

  describe('operandos inválidos', () => {
    const invalidValues = ['', '   ', 'abc', '12abc', '1.2.3', 'NaN', undefined, null];

    for (const value of invalidValues) {
      it(`rejeita o primeiro operando inválido ${JSON.stringify(value)}`, () => {
        const result = assertFailure('+', value, 3, 'INVALID_OPERAND');
        assert.equal(result.error.operand, 'first');
        assert.match(result.error.message, /primeiro operando/);
      });

      it(`rejeita o segundo operando inválido ${JSON.stringify(value)}`, () => {
        const result = assertFailure('×', 3, value, 'INVALID_OPERAND');
        assert.equal(result.error.operand, 'second');
        assert.match(result.error.message, /segundo operando/);
      });
    }

    it('rejeita operandos não finitos passados como número', () => {
      assertFailure('+', Number.NaN, 1, 'INVALID_OPERAND');
      assertFailure('+', 1, Number.POSITIVE_INFINITY, 'INVALID_OPERAND');
      assertFailure('-', Number.NEGATIVE_INFINITY, 1, 'INVALID_OPERAND');
    });

    it('identifica o operando inválido ("abc") sem executar a operação', () => {
      const result = assertFailure('÷', 'abc', 2, 'INVALID_OPERAND');
      assert.equal(result.error.operand, 'first');
      assert.match(result.error.message, /"abc"/);
    });

    it('lança InvalidOperandError em evaluate', () => {
      assert.throws(
        () => evaluate('abc', 2, '÷'),
        (error) => {
          assert.ok(error instanceof InvalidOperandError);
          assert.equal(error.code, 'INVALID_OPERAND');
          assert.equal(error.operand, 'first');
          assert.equal(error.rawValue, 'abc');
          return true;
        },
      );
    });
  });

  describe('operador inválido', () => {
    for (const operator of ['!', '', '   ', 'plus', '%', undefined, null]) {
      it(`rejeita o operador ${JSON.stringify(operator)}`, () => {
        const result = assertFailure(operator, 2, 3, 'INVALID_OPERATOR');
        assert.match(result.error.message, /Operador inválido/);
      });
    }

    it('lança InvalidOperatorError em evaluate', () => {
      assert.throws(
        () => evaluate(2, 3, '%'),
        (error) => {
          assert.ok(error instanceof InvalidOperatorError);
          assert.equal(error.code, 'INVALID_OPERATOR');
          assert.equal(error.rawOperator, '%');
          return true;
        },
      );
    });
  });
});

describe('casos de limite', () => {
  it('soma inteiros acima de Number.MAX_SAFE_INTEGER sem perder precisão', () => {
    assertOperation('+', '9007199254740993', 1, '9007199254740994');
    assertOperation('+', Number.MAX_SAFE_INTEGER, 1, '9007199254740992');
  });

  it('opera com operandos muito grandes (30 dígitos)', () => {
    assertOperation('+', '123456789012345678901234567890', 1, '123456789012345678901234567891');
    assertOperation('×', '999999999999999', 9, '8999999999999991');
    assertOperation('-', '100000000000000000000', '1', '99999999999999999999');
  });

  it('opera com operandos muito pequenos (6 casas decimais)', () => {
    assertOperation('×', '0.000001', '0.000001', '0.000000000001');
    assertOperation('+', '0.000001', '0.000002', '0.000003');
  });

  it('devolve resultados negativos em todas as operações', () => {
    assertOperation('+', -3, -10, '-13');
    assertOperation('-', 3, 5, '-2');
    assertOperation('×', 2.5, -4, '-10');
    assertOperation('÷', -9, 2, '-4.5');
  });

  it('trata zero de forma consistente nas quatro operações', () => {
    assertOperation('+', 0, 0, '0');
    assertOperation('-', 0, 0, '0');
    assertOperation('×', 0, 9, '0');
    assertOperation('÷', 0, 9, '0');
  });
});

describe('contrato de confirmação única', () => {
  it('devolve o resultado final formatado numa única chamada', () => {
    const result = calculate('2', '3', '+');

    assert.equal(result.ok, true);
    assert.equal(result.value, '5');
    assert.equal(result.operation, 'add');
    assert.equal(result.operator, OPERATORS.add);
    assert.equal(result.numericValue, 5);
    assert.equal(typeof result.value, 'string', 'o resultado é apresentado como texto formatado');
  });

  it('é determinística: chamadas repetidas devolvem o mesmo resultado', () => {
    const first = calculate('1', '3', '÷');
    const second = calculate('1', '3', '÷');

    assert.deepEqual(second, first);
  });

  it('resolve os símbolos e sinónimos ASCII para a mesma operação', () => {
    assert.equal(resolveOperator('+'), 'add');
    assert.equal(resolveOperator('-'), 'subtract');
    assert.equal(resolveOperator('×'), 'multiply');
    assert.equal(resolveOperator('*'), 'multiply');
    assert.equal(resolveOperator('x'), 'multiply');
    assert.equal(resolveOperator('÷'), 'divide');
    assert.equal(resolveOperator('/'), 'divide');

    assert.deepEqual(calculate('1.5', 4, '*'), calculate('1.5', 4, '×'));
    assert.deepEqual(calculate(9, 2, '/'), calculate(9, 2, '÷'));
  });

  it('aceita vírgula como separador decimal e espaços em branco', () => {
    assertOperation('+', ' 1,5 ', '2,5', '4');
  });
});
