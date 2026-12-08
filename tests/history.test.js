import test from 'node:test';
import assert from 'node:assert/strict';

import { History, LIMITE_APRESENTACAO } from '../src/history.js';

test('history: adicionar atribui posições cronológicas a partir de 1', () => {
  const history = new History();
  assert.equal(history.total(), 0);

  const primeira = history.adicionar('2+3', '5');
  const segunda = history.adicionar('1/4', '0.25');

  assert.deepEqual({ ...primeira }, { indice: 1, expressao: '2+3', resultado: '5' });
  assert.deepEqual({ ...segunda }, { indice: 2, expressao: '1/4', resultado: '0.25' });
  assert.equal(history.total(), 2);
  assert.deepEqual(
    history.entradas().map((entrada) => entrada.indice),
    [1, 2],
  );
});

test('history: preserva a expressão tal como foi submetida e o resultado textual', () => {
  const history = new History();

  const entrada = history.adicionar('2 + 3 * (4 - 1)', '11');

  assert.equal(entrada.expressao, '2 + 3 * (4 - 1)');
  assert.equal(entrada.resultado, '11');
});

test('history: entradas devolvidas são imutáveis e não expõem o estado interno', () => {
  const history = new History();
  history.adicionar('2+3', '5');

  const copia = history.entradas();
  copia.push({ indice: 99, expressao: 'x', resultado: 'y' });

  assert.equal(history.total(), 1, 'mutar a cópia não deve alterar o histórico');
  assert.equal(history.entradas()[0].indice, 1);
  assert.throws(() => {
    // @ts-expect-error a entrada é congelada de propósito
    history.entradas()[0].resultado = 'alterado';
  }, TypeError);
  assert.equal(history.entradas()[0].resultado, '5');
});

test('history: listarUltimos devolve as N entradas mais recentes por ordem crescente', () => {
  const history = new History();
  for (let i = 1; i <= 5; i += 1) {
    history.adicionar(`1+${i}`, String(1 + i));
  }

  const ultimos = history.listarUltimos(3);

  assert.deepEqual(
    ultimos.map((entrada) => entrada.indice),
    [3, 4, 5],
    'deve preservar a numeração original e a ordem cronológica crescente',
  );
  assert.equal(ultimos.length, 3);
});

test('history: listarUltimos devolve todas as entradas quando o pedido excede o total', () => {
  const history = new History();
  history.adicionar('2+3', '5');
  history.adicionar('3+3', '6');

  const ultimos = history.listarUltimos(10);

  assert.deepEqual(
    ultimos.map((entrada) => entrada.indice),
    [1, 2],
  );
});

test('history: listarUltimos sem argumentos usa o limite de apresentação de 20', () => {
  const history = new History();
  const total = LIMITE_APRESENTACAO + 5;
  for (let i = 1; i <= total; i += 1) {
    history.adicionar(`1+${i}`, String(1 + i));
  }

  const ultimos = history.listarUltimos();

  assert.equal(LIMITE_APRESENTACAO, 20);
  assert.equal(ultimos.length, 20);
  assert.equal(ultimos[0].indice, total - 19, 'deve começar depois das entradas omitidas');
  assert.equal(ultimos.at(-1)?.indice, total);
});

test('history: limpar esvazia o histórico e reinicia a numeração', () => {
  const history = new History();
  history.adicionar('2+3', '5');
  history.adicionar('3+3', '6');

  history.limpar();

  assert.equal(history.total(), 0);
  assert.deepEqual(history.entradas(), []);
  assert.deepEqual(history.listarUltimos(), []);

  const depoisDeLimpar = history.adicionar('4+4', '8');
  assert.equal(depoisDeLimpar.indice, 1);
});

test('history: adicionar rejeita expressão ou resultado vazios', () => {
  const history = new History();

  assert.throws(() => history.adicionar('', '5'), TypeError);
  assert.throws(() => history.adicionar('   ', '5'), TypeError);
  assert.throws(() => history.adicionar('2+3', ''), TypeError);
  assert.equal(history.total(), 0, 'uma tentativa inválida não regista nada');
});

test('history: listarUltimos rejeita quantidades que não sejam inteiros positivos', () => {
  const history = new History();
  history.adicionar('2+3', '5');

  assert.throws(() => history.listarUltimos(0), RangeError);
  assert.throws(() => history.listarUltimos(-1), RangeError);
  assert.throws(() => history.listarUltimos(1.5), RangeError);
  assert.equal(history.total(), 1, 'o histórico mantém-se intacto');
});
