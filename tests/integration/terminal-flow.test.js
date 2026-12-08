/**
 * Testes de integração do fluxo de terminal da calculadora.
 *
 * Cobrem os critérios de aceitação da user story: arranque com menu numerado,
 * três cálculos consecutivos na mesma sessão, ajuda, opção inválida, operando
 * inválido, divisão por zero, comando de saída e fim de entrada (EOF).
 *
 * Todos os cenários são exercitados através da entrada e saída padrão do
 * processo real, sem sleeps nem dependências de rede.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runCli } from '../support/run-cli.js';

const MENU_TITLE = 'Escolhe uma operação:';

/**
 * @param {string} haystack
 * @param {string} needle
 * @returns {number}
 */
function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

/**
 * Confirma encerramento controlado: código 0, sem stack trace nem detalhes internos.
 *
 * @param {{ code: number | null, signal: NodeJS.Signals | null, output: string }} result
 */
function assertCleanExit(result) {
  assert.equal(result.signal, null, 'o processo não deve ser terminado por sinal');
  assert.equal(result.code, 0, `código de saída esperado 0, obtido ${result.code}`);
  assert.doesNotMatch(result.output, /^\s+at\s/m, 'a saída não deve conter stack trace');
  assert.ok(
    !result.output.includes('node:internal'),
    'a saída não deve expor caminhos internos do Node',
  );
}

describe('fluxo de terminal - arranque', () => {
  it('apresenta menu numerado com operações, ajuda e comando de saída', async () => {
    const result = await runCli(['sair']);

    assert.equal(result.code, 0);
    assert.ok(result.output.includes('=== Calculadora ==='));
    assert.ok(result.output.includes(MENU_TITLE));
    assert.ok(result.output.includes('1) Soma (+)'));
    assert.ok(result.output.includes('4) Divisão (/)'));
    assert.ok(result.output.includes('6) Raiz quadrada (sqrt)'));
    assert.ok(result.output.includes('"ajuda"'), 'o menu deve mencionar o comando de ajuda');
    assert.ok(result.output.includes('"sair"'), 'o menu deve mencionar o comando de saída');
  });
});

describe('fluxo de terminal - repetição de cálculos', () => {
  it('executa três cálculos consecutivos na mesma sessão e só termina no comando de saída', async () => {
    const result = await runCli([
      // Soma 2 + 3
      '1',
      '2',
      '3',
      // Subtração 10 - 4
      '2',
      '10',
      '4',
      // Multiplicação 6 x 7
      '3',
      '6',
      '7',
      'sair',
    ]);

    assertCleanExit(result);
    assert.equal(countOccurrences(result.stdout, 'Resultado:'), 3);

    const soma = result.stdout.indexOf('Resultado: 5');
    const subtracao = result.stdout.indexOf('Resultado: 6');
    const multiplicacao = result.stdout.indexOf('Resultado: 42');

    assert.ok(soma >= 0, 'esperava o resultado da soma (5)');
    assert.ok(subtracao > soma, 'esperava o resultado da subtração (6) depois da soma');
    assert.ok(multiplicacao > subtracao, 'esperava o resultado da multiplicação (42) no fim');

    // Um menu inicial + um menu após cada cálculo: a sessão manteve-se activa.
    assert.equal(countOccurrences(result.stdout, MENU_TITLE), 4);
    assert.ok(result.stdout.includes('A encerrar a calculadora'));
  });

  it('ignora linhas posteriores ao comando de saída', async () => {
    const result = await runCli(['1', '1', '1', 'sair', '9', '9', '9']);

    assertCleanExit(result);
    assert.equal(countOccurrences(result.stdout, 'Resultado:'), 1);
    assert.ok(result.stdout.includes('Resultado: 2'));
  });

  it('solicita os operandos necessários a cada operação (aridade variável)', async () => {
    const raiz = await runCli(['6', '9', 'sair']);

    assertCleanExit(raiz);
    assert.ok(raiz.stdout.includes('Raiz quadrada - Número: '));
    assert.ok(raiz.stdout.includes('Resultado: 3'));
    assert.ok(
      !raiz.stdout.includes('Segundo número'),
      'a raiz quadrada deve pedir um único operando',
    );

    const potencia = await runCli(['5', '2', '10', 'sair']);

    assertCleanExit(potencia);
    assert.ok(potencia.stdout.includes('Potência - Base: '));
    assert.ok(potencia.stdout.includes('Expoente: '));
    assert.ok(potencia.stdout.includes('Resultado: 1024'));
  });

  it('aceita vírgula como separador decimal', async () => {
    const result = await runCli(['1', '1,5', '2,5', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('Resultado: 4'));
  });
});

describe('fluxo de terminal - ajuda', () => {
  it('apresenta operações e comandos (incluindo saída) e regressa ao menu', async () => {
    const result = await runCli(['ajuda', '1', '2', '3', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('--- Ajuda ---'));
    assert.ok(result.stdout.includes('Operações disponíveis:'));
    assert.ok(result.stdout.includes('1) Soma (+)'));
    assert.ok(result.stdout.includes('6) Raiz quadrada (sqrt) - 1 operando'));
    assert.ok(result.stdout.includes('Comandos:'));
    assert.ok(result.stdout.includes('ajuda | help | ?'));
    assert.ok(
      result.stdout.includes('sair  | exit | q  - terminar a aplicação (código de saída 0)'),
    );

    const helpIndex = result.stdout.indexOf('--- Ajuda ---');
    const menuAfterHelp = result.stdout.indexOf(MENU_TITLE, helpIndex);
    assert.ok(menuAfterHelp > helpIndex, 'o menu deve ser apresentado depois da ajuda');

    // A sessão continua activa após a ajuda.
    assert.ok(result.stdout.includes('Resultado: 5'));
  });

  it('aceita "?" como alias do comando de ajuda', async () => {
    const result = await runCli(['?', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('--- Ajuda ---'));
    assert.equal(countOccurrences(result.stdout, MENU_TITLE), 2);
  });
});

describe('fluxo de terminal - entrada inválida mantém a sessão activa', () => {
  it('trata opção não numérica, vazia e inexistente e volta ao menu', async () => {
    const result = await runCli(['xyz', '', '99', '1', '2', '3', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('Erro: opção inválida "xyz"'));
    assert.ok(result.stdout.includes('Erro: opção inválida (entrada vazia)'));
    assert.ok(result.stdout.includes('Erro: opção inválida "99"'));
    assert.equal(countOccurrences(result.stdout, 'Erro: opção inválida'), 3);

    // Um menu inicial + um menu após cada erro + um menu após o cálculo.
    assert.equal(countOccurrences(result.stdout, MENU_TITLE), 5);
    assert.ok(result.stdout.includes('Resultado: 5'), 'a sessão deve continuar utilizável');
  });

  it('trata operando não numérico sem terminar a sessão', async () => {
    const result = await runCli(['1', 'dois', '1', '2', '3', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('Erro: operando inválido "dois"'));
    assert.ok(result.stdout.includes('Resultado: 5'), 'o cálculo seguinte deve funcionar');
  });

  it('trata operando vazio sem terminar a sessão', async () => {
    const result = await runCli(['1', '2', '', '1', '4', '5', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('Erro: operando inválido (entrada vazia)'));
    assert.ok(result.stdout.includes('Resultado: 9'), 'a sessão deve continuar após o erro');
  });

  it('trata divisão por zero com mensagem de domínio e mantém a sessão activa', async () => {
    const result = await runCli(['4', '10', '0', '4', '10', '5', 'sair']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('Erro: Não é possível dividir por zero.'));
    assert.equal(countOccurrences(result.stdout, 'Resultado:'), 1);
    assert.ok(result.stdout.includes('Resultado: 2'), 'a sessão deve continuar após o erro');
  });

  it('trata raiz quadrada de número negativo como erro de domínio recuperável', async () => {
    const result = await runCli(['6', '-1', '6', '16', 'sair']);

    assertCleanExit(result);
    assert.ok(
      result.stdout.includes(
        'Erro: Não é possível calcular a raiz quadrada de um número negativo.',
      ),
    );
    assert.ok(result.stdout.includes('Resultado: 4'));
  });
});

describe('fluxo de terminal - saída controlada', () => {
  it('termina com sucesso e sem stack trace no comando de saída', async () => {
    const result = await runCli(['sair']);

    assertCleanExit(result);
    assert.equal(result.stderr, '', 'não deve escrever nada em stderr');
    assert.ok(result.stdout.includes('A encerrar a calculadora'));
    assert.equal(countOccurrences(result.stdout, MENU_TITLE), 1);
  });

  it('aceita "exit" como alias do comando de saída', async () => {
    const result = await runCli(['exit']);

    assertCleanExit(result);
    assert.ok(result.stdout.includes('A encerrar a calculadora'));
  });

  it('encerra de forma controlada quando a entrada padrão fecha (EOF)', async () => {
    const result = await runCli([]);

    assertCleanExit(result);
    assert.equal(result.stderr, '');
    assert.ok(result.stdout.includes('Entrada terminada'));
  });

  it('encerra de forma controlada quando o EOF ocorre a meio de um cálculo', async () => {
    const result = await runCli(['1', '5']);

    assertCleanExit(result);
    assert.equal(result.stderr, '');
    assert.ok(result.stdout.includes('Entrada terminada'));
    assert.equal(countOccurrences(result.stdout, 'Resultado:'), 0);
  });
});
