import { describe, expect, it } from 'vitest';

import {
  isCalculationInput,
  isEmptyInput,
  isInvalidInput,
  isSystemCommandInput,
  parseCommandLine,
  type CalculationInput,
  type EmptyInput,
  type InvalidInput,
  type ParsedInput,
  type SystemCommandInput,
} from './parse-command-line.js';

function expectCalculation(input: ParsedInput): CalculationInput {
  if (!isCalculationInput(input)) {
    throw new Error(`esperava um cálculo, recebi "${input.kind}" para "${input.raw}"`);
  }
  return input;
}

function expectInvalid(input: ParsedInput): InvalidInput {
  if (!isInvalidInput(input)) {
    throw new Error(`esperava uma entrada inválida, recebi "${input.kind}" para "${input.raw}"`);
  }
  return input;
}

function expectEmpty(input: ParsedInput): EmptyInput {
  if (!isEmptyInput(input)) {
    throw new Error(`esperava entrada vazia, recebi "${input.kind}" para "${input.raw}"`);
  }
  return input;
}

function expectSystemCommand(input: ParsedInput): SystemCommandInput {
  if (!isSystemCommandInput(input)) {
    throw new Error(`esperava um comando de sistema, recebi "${input.kind}" para "${input.raw}"`);
  }
  return input;
}

describe('parseCommandLine – entrada vazia', () => {
  it.each(['', ' ', '    ', '\t', '\n', '  \t \n '])(
    'não executa cálculo para %j',
    (raw) => {
      const input = expectEmpty(parseCommandLine(raw));

      expect(input.kind).toBe('empty');
      expect(input).not.toHaveProperty('operands');
      expect(input).not.toHaveProperty('operation');
    },
  );

  it('preserva a linha original para diagnóstico', () => {
    expect(expectEmpty(parseCommandLine('   ')).raw).toBe('   ');
  });
});

describe('parseCommandLine – comandos de sistema', () => {
  it.each([
    ['ajuda', 'help'],
    ['help', 'help'],
    ['?', 'help'],
    ['AJUDA', 'help'],
    ['sair', 'exit'],
    ['exit', 'exit'],
    ['quit', 'exit'],
    ['Sair', 'exit'],
    ['QUIT', 'exit'],
  ] as const)('encaminha %j como comando de sistema %j', (raw, expected) => {
    const input = expectSystemCommand(parseCommandLine(raw));

    expect(input.command).toBe(expected);
    expect(input).not.toHaveProperty('operands');
  });

  it('tolera espaços em volta do comando', () => {
    expect(expectSystemCommand(parseCommandLine('  sair  ')).command).toBe('exit');
  });

  it.each(['sair agora', 'exit 0', 'ajuda +'])(
    'rejeita %j por não aceitar argumentos',
    (raw) => {
      const input = expectInvalid(parseCommandLine(raw));

      expect(input.code).toBe('UNEXPECTED_ARGUMENTS');
      expect(input.message).toMatch(/não aceita argumentos/);
    },
  );
});

describe('parseCommandLine – comandos de cálculo bem formados', () => {
  it.each([
    ['+ 2 3', 'add', [2, 3]],
    ['- 8 3', 'subtract', [8, 3]],
    ['* 6 7', 'multiply', [6, 7]],
    ['/ 10 4', 'divide', [10, 4]],
    ['% 10 3', 'modulo', [10, 3]],
    ['^ 2 8', 'power', [2, 8]],
    ['soma 2 3', 'add', [2, 3]],
    ['subtracao 9 4', 'subtract', [9, 4]],
    ['multiplicar 4 5', 'multiply', [4, 5]],
    ['divisao 9 3', 'divide', [9, 3]],
  ] as const)(
    'interpreta %j como operação %j',
    (raw, operationId, operands) => {
      const input = expectCalculation(parseCommandLine(raw));

      expect(input.operation.id).toBe(operationId);
      expect(input.operands).toEqual(operands);
      expect(input.raw).toBe(raw);
    },
  );

  it.each([
    ['2 + 3', 'add', [2, 3]],
    ['9 - 4', 'subtract', [9, 4]],
    ['7 * 6', 'multiply', [7, 6]],
    ['100 / 8', 'divide', [100, 8]],
    ['2 ^ 10', 'power', [2, 10]],
  ] as const)(
    'aceita o formato infixo %j',
    (raw, operationId, operands) => {
      const input = expectCalculation(parseCommandLine(raw));

      expect(input.operation.id).toBe(operationId);
      expect(input.operands).toEqual(operands);
    },
  );

  it('extrai operandos decimais, negativos e em notação científica', () => {
    const negative = expectCalculation(parseCommandLine('7.5 * -2'));
    expect(negative.operands).toEqual([7.5, -2]);

    const scientific = expectCalculation(parseCommandLine('1e3 + .5'));
    expect(scientific.operands).toEqual([1000, 0.5]);

    const prefixed = expectCalculation(parseCommandLine('- -5 3'));
    expect(prefixed.operation.id).toBe('subtract');
    expect(prefixed.operands).toEqual([-5, 3]);
  });

  it('normaliza espaços múltiplos, tabs e maiúsculas', () => {
    const input = expectCalculation(parseCommandLine('  \t SOMA  2\t\t3  '));

    expect(input.operation.id).toBe('add');
    expect(input.operands).toEqual([2, 3]);
    expect(input.raw).toBe('  \t SOMA  2\t\t3  ');
  });

  it('entrega o operador canónico à execução', () => {
    const input = expectCalculation(parseCommandLine('vezes 3 4'));

    expect(input.operation).toMatchObject({ id: 'multiply', symbol: '*' });
  });
});

describe('parseCommandLine – rejeição de entradas inválidas', () => {
  it('rejeita um número de operandos inferior ao esperado', () => {
    const input = expectInvalid(parseCommandLine('+ 2'));

    expect(input.code).toBe('INVALID_OPERAND_COUNT');
    expect(input.message).toContain('esperados 2, recebidos 1');
    expect(input).not.toHaveProperty('operands');
  });

  it('rejeita um número de operandos superior ao esperado', () => {
    const input = expectInvalid(parseCommandLine('+ 2 3 4'));

    expect(input.code).toBe('INVALID_OPERAND_COUNT');
    expect(input.message).toContain('esperados 2, recebidos 3');
  });

  it.each([
    ['+ 2 abc'],
    ['+ abc 2'],
    ['+ 2 NaN'],
    ['+ Infinity 3'],
    ['+ 2 1.2.3'],
    ['+ 2 0x1F'],
    ['+ 2 3.'],
  ])('rejeita o operando inválido em %j', (raw) => {
    const input = expectInvalid(parseCommandLine(raw));

    expect(input.code).toBe('INVALID_OPERAND');
    expect(input.message).toContain('Operando inválido');
    expect(input).not.toHaveProperty('operands');
  });

  it('indica o separador decimal correto quando se usa vírgula', () => {
    const input = expectInvalid(parseCommandLine('+ 2 3,5'));

    expect(input.code).toBe('INVALID_OPERAND');
    expect(input.message).toContain('3,5');
    expect(input.message).toContain('ponto (.)');
  });

  it('rejeita operandos em falta quando só é escrita a operação', () => {
    const input = expectInvalid(parseCommandLine('+ '));

    expect(input.code).toBe('INVALID_OPERAND_COUNT');
    expect(input.message).toContain('esperados 2, recebidos 0');
  });

  it.each(['xyz', 'raiz'])('rejeita o comando desconhecido %j', (raw) => {
    const input = expectInvalid(parseCommandLine(raw));

    expect(input.code).toBe('UNKNOWN_COMMAND');
    expect(input.message).toContain('ajuda');
  });

  it.each(['raiz 9', '10 3'])('rejeita a operação desconhecida em %j', (raw) => {
    const input = expectInvalid(parseCommandLine(raw));

    expect(input.code).toBe('UNKNOWN_OPERATION');
    expect(input.message).toMatch(/Operação não reconhecida/);
    expect(input.message).toContain('+ - * / % ^');
  });

  it('rejeita entradas com mais do que um operador', () => {
    const input = expectInvalid(parseCommandLine('+ 2 *'));

    expect(input.code).toBe('AMBIGUOUS_OPERATION');
    expect(input).not.toHaveProperty('operands');
  });

  it('rejeita o operador em posição não suportada', () => {
    const input = expectInvalid(parseCommandLine('2 3 +'));

    expect(input.code).toBe('INVALID_OPERATOR_POSITION');
    expect(input.message).toContain('+ 2 3');
  });

  it('devolve sempre um motivo e uma mensagem não vazios', () => {
    for (const raw of ['', 'xyz', 'raiz 9', '+ 2', '+ 2 abc', '+ 2 *', '2 3 +', 'sair 1']) {
      const input = parseCommandLine(raw);
      if (isInvalidInput(input)) {
        expect(input.code.length).toBeGreaterThan(0);
        expect(input.message.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('parseCommandLine – sequência de N interações na mesma sessão', () => {
  it('processa cada linha de forma independente e determinística', () => {
    const lines = ['+ 1 2', 'soma 3 4', 'dados', '* 5 6', '', 'ajuda', '/ 8 2'];

    const results = lines.map(parseCommandLine);

    expect(results.map((result) => result.kind)).toEqual([
      'calculation',
      'calculation',
      'invalid',
      'calculation',
      'empty',
      'system',
      'calculation',
    ]);
    expect(expectCalculation(results[0] as ParsedInput).operands).toEqual([1, 2]);
    expect(expectCalculation(results[1] as ParsedInput).operands).toEqual([3, 4]);
    expect(expectCalculation(results[3] as ParsedInput).operands).toEqual([5, 6]);
    expect(expectCalculation(results[6] as ParsedInput).operands).toEqual([8, 2]);
  });

  it('não mantém estado entre interpretações da mesma linha', () => {
    expect(parseCommandLine('+ 2 3')).toEqual(parseCommandLine('+ 2 3'));
  });
});
