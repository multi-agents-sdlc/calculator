import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  COMMANDS,
  COMMAND_DESCRIPTIONS,
  FIRST_OPERATION_NUMBER,
  LAST_OPERATION_NUMBER,
  MENU_INSTRUCTION,
  MENU_PROMPT,
  MENU_TITLE,
  MENU_WIDTH,
  OPERATIONS,
  createMenuRenderer,
  formatCommandLines,
  formatMenu,
  formatOperationLines,
  printMenu,
} from '../src/menu.js';
import { startSession } from '../src/main.js';

const MAIN_ENTRY_POINT = fileURLToPath(new URL('../src/main.js', import.meta.url));

/**
 * Cria uma função de escrita que acumula tudo o que lhe é enviado.
 *
 * @returns {{ write: (chunk: string) => void, output: () => string, chunks: string[] }}
 */
function createWriteSpy() {
  const chunks = [];
  return {
    chunks,
    write(chunk) {
      chunks.push(chunk);
    },
    output() {
      return chunks.join('');
    },
  };
}

/**
 * Executa o ponto de entrada num processo separado.
 *
 * @param {{ input?: string }} [options]
 * @returns {Promise<{ code: number, stdout: string, stderr: string }>}
 */
function runEntryPoint({ input = '' } = {}) {
  return new Promise((resolve) => {
    const child = execFile(process.execPath, [MAIN_ENTRY_POINT], { encoding: 'utf8' }, (error, stdout, stderr) => {
      resolve({ code: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout, stderr });
    });
    child.stdin?.end(input);
  });
}

test('o menu apresenta título, operações numeradas e a instrução de escolha', () => {
  const menu = formatMenu();

  assert.ok(menu.includes(MENU_TITLE), 'o título do menu deve ser apresentado');
  assert.ok(menu.includes('Operações disponíveis:'), 'deve existir a secção de operações');
  assert.ok(menu.includes('Comandos:'), 'deve existir a secção de comandos');
  assert.ok(menu.includes(MENU_INSTRUCTION), 'o menu deve indicar como introduzir a escolha');
  assert.ok(
    MENU_INSTRUCTION.includes(`${FIRST_OPERATION_NUMBER}-${LAST_OPERATION_NUMBER}`),
    'a instrução deve indicar o intervalo de números válidos',
  );
});

test('cada operação tem número e texto explícito que a identifica', () => {
  const lines = formatOperationLines();

  assert.equal(lines.length, OPERATIONS.length);

  for (const [index, operation] of OPERATIONS.entries()) {
    const line = lines[index];
    assert.match(
      line,
      new RegExp(`^ {2}${operation.number} - `),
      `a linha de "${operation.label}" deve começar pelo número`,
    );
    assert.ok(line.includes(operation.label), `a linha ${operation.number} deve conter o nome da operação`);
    assert.ok(line.includes(operation.expression), `a linha ${operation.number} deve conter a forma da operação`);
    assert.ok(line.trim().length > 0, 'nenhuma opção pode ser apresentada como linha vazia');
  }

  assert.deepEqual(
    OPERATIONS.map((operation) => operation.number),
    [1, 2, 3, 4],
    'as operações devem ser numeradas sequencialmente a partir de 1',
  );
});

test('o menu apresenta o comando de ajuda e o comando de saída com descrição', () => {
  const menu = formatMenu();

  assert.equal(COMMANDS.help, 'ajuda');
  assert.equal(COMMANDS.exit, 'sair');

  for (const command of Object.values(COMMANDS)) {
    assert.ok(menu.includes(command), `o menu deve listar o comando "${command}"`);
    assert.ok(COMMAND_DESCRIPTIONS[command], `o comando "${command}" deve ter descrição`);
    assert.ok(menu.includes(COMMAND_DESCRIPTIONS[command]), `a descrição de "${command}" deve aparecer no menu`);
  }

  assert.ok(
    formatCommandLines().some((line) => line.includes(COMMANDS.exit) && line.includes('encerrar a aplicação')),
    'a forma de sair deve ser explícita no menu',
  );
});

test('o menu é legível e não tem linhas duplicadas, truncadas ou sequências de controlo', () => {
  const menu = formatMenu();
  const lines = menu.split('\n').filter((line) => line !== '');

  assert.equal(menu.trimEnd() + '\n', menu, 'o menu deve terminar numa única quebra de linha');
  assert.ok(!menu.includes('\r'), 'não deve conter retornos de carro');
  assert.ok(!/\u001B\[/.test(menu), 'não deve conter códigos ANSI');

  for (const line of lines) {
    assert.equal(line.trimEnd(), line, `a linha "${line}" não deve ter espaços à direita`);
    assert.ok(line.length <= MENU_WIDTH, `a linha "${line}" não deve exceder a largura do menu`);
  }

  assert.equal(new Set(lines).size, lines.length, 'não deve haver linhas repetidas no mesmo menu');
});

test('o menu pode ser impresso repetidamente com o mesmo conteúdo', () => {
  const first = createWriteSpy();
  const second = createWriteSpy();

  printMenu(first.write);
  printMenu(second.write);

  assert.equal(first.output(), second.output(), 'reimprimir o menu deve produzir o mesmo texto');
  assert.ok(first.output().startsWith(formatMenu()), 'a impressão deve começar pelo bloco do menu');
  assert.ok(first.output().endsWith(MENU_PROMPT), 'a impressão deve terminar no prompt à espera de escolha');
});

test('reimprimir após uma acção acrescenta um bloco completo sem duplicar linhas dentro de cada bloco', () => {
  const spy = createWriteSpy();
  const renderer = createMenuRenderer(spy.write);

  renderer.print();
  const afterFirstPrint = spy.output();

  renderer.print();
  const afterSecondPrint = spy.output();

  assert.equal(afterSecondPrint, afterFirstPrint + afterFirstPrint, 'cada impressão acrescenta um bloco igual');
  assert.equal(afterSecondPrint.split(MENU_TITLE).length - 1, 2, 'o título aparece uma vez por impressão');
  assert.equal(afterSecondPrint.split(MENU_PROMPT).length - 1, 2, 'o prompt aparece uma vez por impressão');
});

test('o arranque apresenta o menu antes de qualquer leitura de comandos', () => {
  const spy = createWriteSpy();

  const exitCode = startSession({ write: spy.write });

  assert.equal(exitCode, 0, 'o arranque deve reportar sucesso');
  assert.ok(spy.output().includes(MENU_TITLE), 'o menu deve ser apresentado no arranque');
  assert.ok(spy.output().includes(COMMANDS.help), 'o comando de ajuda deve estar visível no arranque');
  assert.ok(spy.output().includes(COMMANDS.exit), 'o comando de saída deve estar visível no arranque');
  assert.ok(spy.chunks.length > 0, 'o arranque deve escrever na saída');
});

test('executar a aplicação no terminal mostra o menu e termina com código de sucesso', async () => {
  const { code, stdout, stderr } = await runEntryPoint();

  assert.equal(code, 0, 'a aplicação deve terminar com código de saída 0');
  assert.equal(stderr, '', 'não deve ser apresentada qualquer stack trace');
  assert.ok(stdout.includes(MENU_TITLE), 'o menu deve ser apresentado no terminal');
  assert.ok(stdout.includes('Operações disponíveis:'), 'o menu deve listar operações');
  assert.ok(stdout.includes(COMMANDS.help) && stdout.includes(COMMANDS.exit), 'o menu deve listar os comandos');
  assert.ok(stdout.endsWith(MENU_PROMPT), 'a aplicação deve ficar pronta a receber uma escolha');
});

test('com a entrada padrão fechada o arranque continua a terminar de forma controlada', async () => {
  const { code, stdout, stderr } = await runEntryPoint({ input: '' });

  assert.equal(code, 0, 'o fim da entrada padrão não deve traduzir-se em erro de processo');
  assert.equal(stderr, '', 'não deve ser apresentada qualquer stack trace');
  assert.ok(stdout.includes(MENU_TITLE), 'o menu deve ser apresentado antes do encerramento');
});
