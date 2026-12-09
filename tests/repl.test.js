import assert from 'node:assert/strict';
import test, { describe } from 'node:test';

import { DEFAULT_PROMPT, helpText, processLine, runRepl } from '../src/repl.js';

/** Converte uma lista de linhas numa sequência assíncrona, como o readline faz. */
async function* asLines(lines) {
  for (const line of lines) {
    yield line;
  }
}

/** Corre o ciclo com um writer em memória e devolve o output acumulado. */
async function run(lines, options = {}) {
  const chunks = [];
  const exitCode = await runRepl({
    lines: asLines(lines),
    write: (text) => chunks.push(text),
    ...options,
  });
  return { exitCode, output: chunks.join('') };
}

describe('ciclo interativo', () => {
  test('calcula 2 + 3 e 4 * 5 sequencialmente, voltando ao prompt', async () => {
    const { exitCode, output } = await run(['2 + 3', '4 * 5']);

    assert.equal(output, '> 5\n> 20\n> ');
    assert.equal(exitCode, 0);
  });

  test('repete o cálculo após resultado (subtração e divisão)', async () => {
    const { output } = await run(['10 - 4', '9 / 3']);

    assert.equal(output, `> 6\n> 3\n${DEFAULT_PROMPT}`);
  });

  test('apresenta decimais sem arredondar para inteiro', async () => {
    const { output } = await run(['7.5 / 2', '0.1 + 0.2']);

    assert.equal(output, `> 3.75\n> 0.3\n${DEFAULT_PROMPT}`);
  });

  test('apresenta resultados negativos', async () => {
    const { output } = await run(['-5 + 2']);

    assert.equal(output, `> -3\n${DEFAULT_PROMPT}`);
  });

  test('continua após divisão por zero e não mostra resultado', async () => {
    const { exitCode, output } = await run(['5 / 0', '1 + 1']);

    assert.match(output, /divisão por zero não é permitida/);
    assert.doesNotMatch(output, /Infinity|NaN/);
    assert.equal(output.endsWith('> 2\n> '), true);
    assert.equal(exitCode, 0);
  });

  test('continua após entrada inválida e calcula a linha seguinte', async () => {
    const { exitCode, output } = await run(['abc + 2', '5 ^ 2', '5 +', '2 + 3']);

    assert.equal(output.match(/Erro:/g)?.length, 3);
    assert.match(output, /<número> <operador> <número>/);
    assert.equal(output.endsWith(`> 5\n${DEFAULT_PROMPT}`), true);
    assert.equal(exitCode, 0);
  });

  test('linha vazia não calcula nem mostra erro', async () => {
    const { output } = await run(['', '   ', '2 + 3']);

    assert.equal(output, `> > > 5\n${DEFAULT_PROMPT}`);
    assert.doesNotMatch(output, /Erro:/);
  });

  test('comando de saída termina com código 0 (case-insensitive)', async () => {
    for (const command of ['sair', 'SAIR', 'Sair']) {
      const { exitCode, output } = await run([command, '2 + 3']);

      assert.equal(exitCode, 0);
      assert.equal(output, DEFAULT_PROMPT);
    }
  });

  test('fim de entrada (EOF/Ctrl+D) termina de forma limpa', async () => {
    const { exitCode, output } = await run([]);

    assert.equal(exitCode, 0);
    assert.equal(output, DEFAULT_PROMPT);
  });

  test('fim de entrada após cálculos termina com código 0', async () => {
    const { exitCode, output } = await run(['2 + 3']);

    assert.equal(exitCode, 0);
    assert.equal(output, `> 5\n${DEFAULT_PROMPT}`);
  });

  test('comando de ajuda apresenta formato, operadores e saída', async () => {
    const { exitCode, output } = await run(['ajuda', 'AJUDA', '2 + 3']);

    assert.equal(output.match(/Formato de entrada/g)?.length, 2);
    assert.match(output, /\+ - \* \//);
    assert.match(output, /"sair"/);
    assert.match(output, /<número> <operador> <número>/);
    assert.equal(output.endsWith(`> 5\n${DEFAULT_PROMPT}`), true);
    assert.equal(exitCode, 0);
  });

  test('prompt configurável é usado em cada iteração', async () => {
    const { output } = await run(['2 + 3'], { prompt: 'calc> ' });

    assert.equal(output, 'calc> 5\ncalc> ');
  });
});

describe('processLine', () => {
  test('devolve continue para resultado e exit para comando de saída', () => {
    const chunks = [];
    const write = (text) => chunks.push(text);

    assert.equal(processLine('2 + 3', write), 'continue');
    assert.equal(processLine('sair', write), 'exit');
    assert.equal(processLine('', write), 'continue');
    assert.equal(chunks.join(''), '5\n');
  });

  test('tolera linhas com CRLF', () => {
    const chunks = [];
    const outcome = processLine('2 + 3\r', (text) => chunks.push(text));

    assert.equal(outcome, 'continue');
    assert.equal(chunks.join(''), '5\n');
  });
});

describe('texto de ajuda', () => {
  test('menciona o comando de saída e os operadores', () => {
    const text = helpText();

    for (const operator of ['+', '-', '*', '/']) {
      assert.equal(text.includes(operator), true);
    }
    assert.match(text, /sair/);
  });
});
