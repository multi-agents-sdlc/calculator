import assert from 'node:assert/strict';
import { Readable, Writable } from 'node:stream';
import test from 'node:test';

import { runSession } from '../src/session.js';
import { EOF_MESSAGE, EXIT_MESSAGE, MENU_PROMPT } from '../src/menu.js';

class OutputCollector extends Writable {
  constructor() {
    super();
    this.chunks = [];
  }

  _write(chunk, _encoding, callback) {
    this.chunks.push(String(chunk));
    callback();
  }

  get text() {
    return this.chunks.join('');
  }
}

/**
 * Executa uma sessão com as linhas dadas como entrada padrão
 * e devolve o resultado mais a saída completa escrita.
 * @param {string[]} lines
 */
async function run(lines) {
  const text = lines.map((line) => `${line}\n`).join('');
  const input = Readable.from([text], { objectMode: false });
  const output = new OutputCollector();

  const result = await runSession({ input, output });

  return { ...result, output: output.text };
}

function countOccurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

function assertNoStackTrace(output) {
  assert.doesNotMatch(output, /^\s+at\s/m, 'a saída não deve conter stack trace');
  assert.doesNotMatch(output, /npm ERR!/, 'a saída não deve conter stack trace do runtime');
}

test('arranque apresenta menu numerado com operações, ajuda e saída', async () => {
  const { output, exitCode } = await run(['s']);

  for (const operation of ['Soma', 'Subtracção', 'Multiplicação', 'Divisão']) {
    assert.match(output, new RegExp(operation));
  }
  assert.match(output, /^\s*1 - Soma \(/m);
  assert.match(output, /^\s*4 - Divisão \(/m);
  assert.match(output, /^\s*h - ajuda$/m);
  assert.match(output, /^\s*s - sair$/m);
  assert.equal(exitCode, 0);
});

test('opção válida pede os operandos antes de calcular e apresenta o resultado', async () => {
  const { output } = await run(['1', '2', '3', 's']);

  const promptOperandA = output.indexOf('Operando A: ');
  const promptOperandB = output.indexOf('Operando B: ');
  const result = output.indexOf('Resultado: 2 + 3 = 5');

  assert.ok(promptOperandA >= 0, 'deve pedir o primeiro operando');
  assert.ok(promptOperandB > promptOperandA, 'deve pedir o segundo operando');
  assert.ok(result > promptOperandB, 'o resultado surge depois dos operandos');
});

test('divisão pede dividendo e divisor', async () => {
  const { output } = await run(['4', '8', '2', 's']);

  assert.match(output, /Operando Dividendo: /);
  assert.match(output, /Operando Divisor: /);
  assert.match(output, /Resultado: 8 ÷ 2 = 4/);
});

test('cálculo com sucesso regressa ao menu sem terminar', async () => {
  const { output, exitCode } = await run(['1', '2', '3', 's']);

  // Menu inicial + menu após o resultado.
  assert.equal(countOccurrences(output, MENU_PROMPT), 2);
  assert.equal(exitCode, 0);
});

test('três cálculos seguidos na mesma sessão', async () => {
  const { output, exitCode } = await run(['1', '2', '3', '2', '5', '1', '3', '2.5', '4', 's']);

  assert.match(output, /Resultado: 2 \+ 3 = 5/);
  assert.match(output, /Resultado: 5 - 1 = 4/);
  assert.match(output, /Resultado: 2\.5 × 4 = 10/);

  // Menu inicial + um menu após cada um dos três resultados.
  assert.equal(countOccurrences(output, MENU_PROMPT), 4);
  assert.equal(exitCode, 0);
});

test('comando de ajuda lista operações e forma de sair e mantém a sessão activa', async () => {
  const { output, exitCode } = await run(['h', '1', '1', '1', 's']);

  assert.match(output, /=== Ajuda ===/);
  assert.match(output, /1 - Soma \(\+\)/);
  assert.match(output, /s, sair, q\s+- encerra a aplicação/);
  assert.match(output, /Resultado: 1 \+ 1 = 2/);
  assert.equal(exitCode, 0);
});

test('opção inexistente, vazia ou não numérica apresenta erro e volta ao menu', async () => {
  const { output, exitCode } = await run(['9', '', 'abc', '1', '4', '4', 's']);

  assert.match(output, /Opção inexistente: 9\./);
  assert.match(output, /Entrada vazia\./);
  assert.match(output, /Opção inválida: "abc"\./);
  assert.match(output, /Resultado: 4 \+ 4 = 8/);
  assert.equal(exitCode, 0);
  assertNoStackTrace(output);
});

test('divisão por zero apresenta erro específico e mantém a sessão activa', async () => {
  const { output, exitCode } = await run(['4', '1', '0', '1', '2', '2', 's']);

  assert.match(output, /Erro: Não é possível dividir por zero\./);
  assert.match(output, /Resultado: 2 \+ 2 = 4/);
  assert.equal(exitCode, 0);
});

test('operando inválido apresenta erro específico e mantém a sessão activa', async () => {
  const { output, exitCode } = await run(['1', 'abc', '1', '2', '3', 's']);

  assert.match(output, /Erro: "abc" não é um número válido\./);
  assert.match(output, /Resultado: 2 \+ 3 = 5/);
  assert.equal(exitCode, 0);
});

test('aceita vírgula como separador decimal do operando', async () => {
  const { output } = await run(['1', '1,5', '2', 's']);

  assert.match(output, /Resultado: 1\.5 \+ 2 = 3\.5/);
});

test('comando de saída apresenta mensagem de encerramento e não volta a pedir entrada', async () => {
  const { output, exitCode, reason } = await run(['1', '2', '3', 's']);

  assert.equal(exitCode, 0);
  assert.equal(reason, 'exit-command');
  assert.match(output, /A encerrar a calculadora\. Até breve!/);

  // Nada é escrito depois da mensagem de encerramento (sem novos menus/pedidos).
  assert.equal(output.slice(output.indexOf(EXIT_MESSAGE) + EXIT_MESSAGE.length).trim(), '');
  assert.equal(countOccurrences(output, MENU_PROMPT), 2);
  assertNoStackTrace(output);
});

test('EOF no menu encerra de forma controlada com código de sucesso', async () => {
  const { output, exitCode, reason } = await run([]);

  assert.equal(exitCode, 0);
  assert.equal(reason, 'eof');
  assert.ok(output.includes(EOF_MESSAGE));
  assertNoStackTrace(output);
});

test('EOF durante os operandos encerra de forma controlada com código de sucesso', async () => {
  const { output, exitCode, reason } = await run(['1', '2']);

  assert.equal(exitCode, 0);
  assert.equal(reason, 'eof');
  assert.match(output, /Operando B: /);
  assert.ok(output.includes(EOF_MESSAGE));
  assert.equal(output.endsWith(`${EOF_MESSAGE}\n`), true, 'a mensagem de EOF é a última saída');
  assertNoStackTrace(output);
});

test('comando de saída funciona logo após um erro de domínio', async () => {
  const { output, exitCode } = await run(['4', '1', '0', 's']);

  assert.equal(exitCode, 0);
  assert.match(output, /Erro: Não é possível dividir por zero\./);
  assert.match(output, /A encerrar a calculadora/);
  assertNoStackTrace(output);
});

test('a sessão não faz pedidos de entrada depois do comando de saída', async () => {
  const { output } = await run(['s', '1', '2', '3']);

  // Linhas posteriores ao comando de saída são ignoradas.
  assert.doesNotMatch(output, /Operando A: /);
  assert.doesNotMatch(output, /Resultado:/);
  assert.equal(countOccurrences(output, MENU_PROMPT), 1);
});
