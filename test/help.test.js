'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { HELP_TEXT } = require('../src/cli/help.js');

const README_PATH = path.join(__dirname, '..', 'README.md');
const readme = fs.readFileSync(README_PATH, 'utf8');

/** Texto do README com quebras de linha normalizadas para espaços. */
const readmeFlat = readme.replace(/\s+/g, ' ');
/** Texto da ajuda com quebras de linha normalizadas para espaços. */
const helpFlat = HELP_TEXT.replace(/\s+/g, ' ');

/** Comandos listados na tabela "Comandos da sessão interativa" do README. */
function documentedCommands() {
  const matches = readme.matchAll(/^\|\s*`([^`]+)`\s*\|/gm);
  return Array.from(matches, (match) => match[1]);
}

/** Linhas de exemplo de entradas de histórico dentro dos blocos de código. */
function historyEntryExamples() {
  return readme
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s/.test(line));
}

test('a ajuda da CLI descreve `history [N]`', () => {
  assert.match(HELP_TEXT, /history \[N\]/);
});

test('a ajuda da CLI indica a finalidade do comando `history`', () => {
  assert.match(helpFlat, /histórico/i);
  assert.match(helpFlat, /cálculos bem-sucedidos|avaliados com sucesso/i);
});

test('a ajuda da CLI indica o limite por omissão de 20 entradas', () => {
  assert.match(helpFlat, /history \[N\][\s\S]*20/);
  assert.match(helpFlat, /limite por omissão de 20/);
  assert.match(helpFlat, /20 entradas mais recentes/);
});

test('a ajuda da CLI preserva as entradas previamente existentes', () => {
  for (const entry of ['<expressão>', 'help', 'exit']) {
    assert.ok(
      HELP_TEXT.includes(entry),
      `a ajuda deve continuar a listar a entrada ${entry}`,
    );
  }
});

test('a ajuda da CLI mantém a ordem das entradas (history antes de exit)', () => {
  assert.ok(HELP_TEXT.indexOf('help') < HELP_TEXT.indexOf('history [N]'));
  assert.ok(HELP_TEXT.indexOf('history [N]') < HELP_TEXT.indexOf('exit'));
});

test('README e ajuda da CLI documentam exatamente os mesmos comandos', () => {
  const commands = documentedCommands();
  assert.deepEqual(commands, ['<expressão>', 'help', 'history [N]', 'exit']);

  for (const command of commands) {
    assert.ok(
      helpFlat.includes(command.replace(/\s+/g, ' ')),
      `o comando ${command} do README não aparece na ajuda da CLI`,
    );
  }
});

test('README documenta a sintaxe de `history` e `history N`', () => {
  assert.match(readme, /^## .*`history`/m);
  assert.match(readme, /^history\s{2,}#/m);
  assert.match(readme, /^history N\s{2,}#/m);
});

test('README documenta o limite por omissão de 20 entradas', () => {
  assert.match(readmeFlat, /20 entradas mais recentes/);
  assert.match(readmeFlat, /limite por omissão de 20/);
  assert.match(readmeFlat, /numeração original/i);
});

test('README documenta a mensagem de histórico vazio', () => {
  assert.ok(readme.includes('Sem cálculos registados nesta sessão.'));
  assert.match(readmeFlat, /código de saída `0`/);
});

test('README documenta o erro de utilização para N inválido', () => {
  for (const invalid of ['history abc', 'history -1', 'history 0']) {
    assert.ok(readme.includes(invalid), `falta o caso inválido ${invalid}`);
  }
  assert.ok(
    readme.includes('Utilização: history [N] (N deve ser um inteiro positivo)'),
  );
  assert.match(readmeFlat, /código de saída diferente de `0`/);
});

test('README explicita o que é e o que não é registado', () => {
  assert.match(readme, /### O que é registado/);
  assert.match(readmeFlat, /avaliados com \*\*sucesso\*\*/);
  assert.match(readmeFlat, /sintaxe inválida ou divisão por zero/);
  assert.match(readmeFlat, /Comandos de consulta \(`help`, `history`, `history N`\)/);
});

test('README documenta a natureza efémera do histórico', () => {
  assert.match(readme, /### Natureza efémera/);
  assert.match(readmeFlat, /apenas em memória/);
  assert.match(readmeFlat, /não há persistência/);
  assert.match(readmeFlat, /nova sessão o histórico começa vazio/);
});

test('README documenta que o resultado é o original, sem recalcular', () => {
  assert.match(readmeFlat, /não é recalculada/);
});

test('exemplos do README respeitam o formato `posição. expressão = resultado`', () => {
  const examples = historyEntryExamples();
  assert.ok(examples.length >= 6, 'o README deve incluir exemplos de listagens');

  for (const example of examples) {
    assert.match(
      example,
      /^\d+\.\s+\S.*\s=\s\S.*$/,
      `exemplo fora do formato documentado: ${example}`,
    );
  }

  assert.ok(examples.includes('1. 2+3 = 5'));
});

test('exemplos do README preservam a numeração original quando truncados', () => {
  assert.ok(readme.includes('6. 1+1 = 2'));
  assert.match(
    readmeFlat,
    /\(existem \d+ cálculos anteriores não apresentados\)/,
  );
  assert.ok(readme.includes('3. 7*6 = 42'));
});
