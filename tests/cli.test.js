import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createFakeIo } from './helpers/fake-io.js';
import { runCalculator } from '../src/cli.js';

describe('menu da calculadora', () => {
  it('apresenta as quatro operações e a opção de saída', async () => {
    const io = createFakeIo(['5']);
    await runCalculator(io);

    assert.match(io.output, /1 - Adição/);
    assert.match(io.output, /2 - Subtração/);
    assert.match(io.output, /3 - Multiplicação/);
    assert.match(io.output, /4 - Divisão/);
    assert.match(io.output, /5 - Sair/);
  });

  it('volta a mostrar o menu depois de cada operação', async () => {
    const io = createFakeIo(['1', '2', '3', '2', '8', '3', '5']);
    await runCalculator(io);

    const menuOccurrences = io.printed.filter((line) => line.includes('Escolha uma operação:'));
    assert.equal(menuOccurrences.length, 3, 'menu deve ser reapresentado antes de cada operação');
  });
});

describe('execução de operações válidas', () => {
  const cases = [
    { option: '1', left: '7', right: '5', expected: '7 + 5 = 12' },
    { option: '2', left: '7', right: '5', expected: '7 - 5 = 2' },
    { option: '3', left: '6', right: '7', expected: '6 × 7 = 42' },
    { option: '4', left: '20', right: '4', expected: '20 ÷ 4 = 5' },
  ];

  for (const { option, left, right, expected } of cases) {
    it(`calcula a operação "${option}" e mostra o resultado`, async () => {
      const io = createFakeIo([option, left, right, '5']);
      const exitCode = await runCalculator(io);

      assert.equal(exitCode, 0);
      assert.ok(io.printed.includes(expected), `output deveria conter "${expected}"`);
    });
  }

  it('aceita operandos negativos e decimais com vírgula', async () => {
    const io = createFakeIo(['1', '-2,5', '4', '5']);
    await runCalculator(io);

    assert.ok(io.printed.includes('-2.5 + 4 = 1.5'));
  });

  it('mantém o resultado de cada iteração isolado', async () => {
    const io = createFakeIo(['3', '2', '3', '2', '10', '4', '5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.ok(io.printed.includes('2 × 3 = 6'));
    assert.ok(io.printed.includes('10 - 4 = 6'));
  });
});

describe('divisão por zero', () => {
  it('mostra erro claro e mantém a aplicação disponível', async () => {
    const io = createFakeIo(['4', '10', '0', '1', '2', '3', '5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(io.output, /Erro: Não é possível dividir por zero\./);
    assert.ok(io.printed.includes('2 + 3 = 5'), 'deve permitir novas operações após o erro');
    assert.doesNotMatch(io.output, /Infinity|NaN/);
  });

  it('não termina o ciclo quando o dividendo também é zero', async () => {
    const io = createFakeIo(['4', '0', '0', '5']);

    await assert.doesNotReject(() => runCalculator(io));
    assert.match(io.output, /Não é possível dividir por zero/);
  });
});

describe('entradas inválidas', () => {
  it('reporta opção de menu inválida e reapresenta o menu', async () => {
    const io = createFakeIo(['9', '0', '', 'sair', '5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(io.output, /Erro: Opção inválida: "9"/);
    assert.match(io.output, /Erro: Opção inválida: "0"/);
    assert.match(io.output, /Erro: Opção inválida: ""/);
    assert.match(io.output, /Erro: Opção inválida: "sair"/);
    assert.ok(io.printed.includes('2 × 3 = 6') === false, 'nenhuma operação deve ter sido executada');
  });

  it('reporta operando inválido sem terminar a aplicação', async () => {
    const io = createFakeIo(['1', 'abc', '5', '2', '3', '5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(io.output, /Valor inválido para o primeiro operando/);
    assert.ok(io.printed.includes('2 - 3 = -1'), 'segunda tentativa deve correr normalmente');
  });

  it('reporta o segundo operando inválido e preserva o primeiro', async () => {
    const io = createFakeIo(['4', '9', ' ', '5']);
    await runCalculator(io);

    assert.match(io.output, /Valor inválido para o segundo operando: entrada vazia/);
  });
});

describe('opção de saída', () => {
  it('termina sem erro e não pede operandos', async () => {
    const io = createFakeIo(['5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.match(io.output, /A sair da calculadora\./);
    assert.deepEqual(io.prompts, ['Opção: ']);
    assert.deepEqual(io.pendingAnswers, []);
  });

  it('ignora espaços em torno da opção de saída', async () => {
    const io = createFakeIo(['  5  ']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.equal(io.prompts.length, 1);
  });

  it('sai depois de operações bem-sucedidas e de erros', async () => {
    const io = createFakeIo(['1', '1', '1', '4', '1', '0', '5']);
    const exitCode = await runCalculator(io);

    assert.equal(exitCode, 0);
    assert.ok(io.printed.includes('A sair da calculadora.'));
  });
});

describe('contrato de runCalculator', () => {
  it('rejeita I/O incompleto', async () => {
    await assert.rejects(() => runCalculator({ print() {} }), TypeError);
  });
});
