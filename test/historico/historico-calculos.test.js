import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test, { describe } from 'node:test';

import {
  HistoricoCalculos,
  criarEntradaHistorico,
  criarHistoricoCalculos,
} from '../../src/historico/index.js';

/**
 * @param {HistoricoCalculos} historico
 * @param {number} quantidade
 */
function preencher(historico, quantidade) {
  for (let indice = 1; indice <= quantidade; indice += 1) {
    historico.append(`1+${indice}`, String(indice + 1));
  }
  return historico;
}

describe('EntradaHistorico', () => {
  test('guarda índice, expressão e resultado sem normalizar o texto submetido', () => {
    const entrada = criarEntradaHistorico({
      indice: 1,
      expressao: '  2 + 3 ',
      resultado: '5',
    });

    assert.deepEqual(entrada, { indice: 1, expressao: '  2 + 3 ', resultado: '5' });
  });

  test('é imutável', () => {
    const entrada = criarEntradaHistorico({ indice: 1, expressao: '2+3', resultado: '5' });

    assert.ok(Object.isFrozen(entrada));
    assert.throws(() => {
      // @ts-expect-error a entidade é imutável por contrato
      entrada.resultado = '999';
    }, TypeError);
    assert.equal(entrada.resultado, '5');
  });

  test('rejeita índice que não seja inteiro positivo', () => {
    assert.throws(() => criarEntradaHistorico({ indice: 0, expressao: '2+3', resultado: '5' }), RangeError);
    assert.throws(() => criarEntradaHistorico({ indice: -1, expressao: '2+3', resultado: '5' }), RangeError);
    assert.throws(() => criarEntradaHistorico({ indice: 1.5, expressao: '2+3', resultado: '5' }), RangeError);
  });

  test('rejeita expressão e resultado que não sejam textos não vazios', () => {
    assert.throws(() => criarEntradaHistorico({ indice: 1, expressao: '', resultado: '5' }), TypeError);
    assert.throws(() => criarEntradaHistorico({ indice: 1, expressao: '2+3', resultado: '  ' }), TypeError);
    assert.throws(
      () => criarEntradaHistorico({ indice: 1, expressao: '2+3', resultado: 5 }),
      TypeError,
    );
  });
});

describe('HistoricoCalculos.append', () => {
  test('atribui índices sequenciais a partir de 1 e incrementa o total', () => {
    const historico = criarHistoricoCalculos();

    assert.equal(historico.append('2+3', '5').indice, 1);
    assert.equal(historico.append('2+3', '5').indice, 2);
    assert.equal(historico.append('2+3', '5').indice, 3);

    assert.equal(historico.total(), 3);
    assert.deepEqual(
      historico.listarUltimos(null).map((entrada) => entrada.indice),
      [1, 2, 3],
    );
  });

  test('preserva a expressão tal como foi submetida e o resultado já formatado', () => {
    const historico = criarHistoricoCalculos();

    historico.append('  (2 + 3) * 4 ', '20');
    historico.append('1/3', '0,3333333');
    historico.append('10/0.5', '20');

    assert.deepEqual(historico.listarUltimos(null), [
      { indice: 1, expressao: '  (2 + 3) * 4 ', resultado: '20' },
      { indice: 2, expressao: '1/3', resultado: '0,3333333' },
      { indice: 3, expressao: '10/0.5', resultado: '20' },
    ]);
  });

  test('não recalcula a expressão: o resultado lido é exatamente o texto registado', () => {
    const historico = criarHistoricoCalculos();
    const resultadoOriginal = '42,00';

    historico.append('6*7', resultadoOriginal);

    const [entrada] = historico.listarUltimos(1);
    assert.equal(entrada.resultado, resultadoOriginal);
    assert.equal(entrada.expressao, '6*7');
  });

  test('rejeita entradas inválidas sem corromper o histórico existente', () => {
    const historico = preencher(criarHistoricoCalculos(), 2);

    assert.throws(() => historico.append('', '5'), TypeError);
    assert.throws(() => historico.append('2+3', ''), TypeError);
    assert.throws(() => historico.append('2+3', /** @type {any} */ (5)), TypeError);

    assert.equal(historico.total(), 2);
    assert.deepEqual(
      historico.listarUltimos(null).map((entrada) => entrada.indice),
      [1, 2],
    );
  });
});

describe('HistoricoCalculos.listarUltimos', () => {
  test('devolve as N entradas mais recentes na ordem de inserção', () => {
    const historico = preencher(criarHistoricoCalculos(), 5);

    const ultimas = historico.listarUltimos(2);

    assert.deepEqual(
      ultimas.map((entrada) => entrada.indice),
      [4, 5],
    );
    assert.deepEqual(ultimas, [
      { indice: 4, expressao: '1+4', resultado: '5' },
      { indice: 5, expressao: '1+5', resultado: '6' },
    ]);
  });

  test('preserva a numeração original quando a leitura é parcial', () => {
    const historico = preencher(criarHistoricoCalculos(), 3);

    assert.deepEqual(
      historico.listarUltimos(3).map((entrada) => entrada.indice),
      [1, 2, 3],
    );
    assert.deepEqual(
      historico.listarUltimos(1).map((entrada) => entrada.indice),
      [3],
    );
  });

  test('devolve todas as entradas quando o limite é nulo ou omitido', () => {
    const historico = preencher(criarHistoricoCalculos(), 4);

    assert.equal(historico.listarUltimos(null).length, 4);
    assert.deepEqual(historico.listarUltimos(), historico.listarUltimos(null));
    assert.deepEqual(
      historico.listarUltimos(null).map((entrada) => entrada.indice),
      [1, 2, 3, 4],
    );
  });

  test('devolve lista vazia quando o limite é zero', () => {
    const historico = preencher(criarHistoricoCalculos(), 2);

    assert.deepEqual(historico.listarUltimos(0), []);
    assert.equal(historico.total(), 2);
  });

  test('devolve todas as entradas quando o limite excede o total', () => {
    const historico = preencher(criarHistoricoCalculos(), 2);

    assert.equal(historico.listarUltimos(99).length, 2);
  });

  test('rejeita limites que não sejam inteiros maiores ou iguais a zero', () => {
    const historico = preencher(criarHistoricoCalculos(), 2);

    assert.throws(() => historico.listarUltimos(-1), RangeError);
    assert.throws(() => historico.listarUltimos(1.5), RangeError);
    assert.throws(() => historico.listarUltimos(/** @type {any} */ ('3')), RangeError);
    assert.equal(historico.total(), 2);
  });

  test('isola o estado interno de alterações feitas pelo chamador', () => {
    const historico = preencher(criarHistoricoCalculos(), 2);

    const entradas = historico.listarUltimos(null);
    entradas.pop();
    entradas.push({ indice: 99, expressao: 'x', resultado: 'y' });

    assert.equal(historico.total(), 2);
    assert.deepEqual(
      historico.listarUltimos(null).map((entrada) => entrada.indice),
      [1, 2],
    );
  });
});

describe('HistoricoCalculos.limpar', () => {
  test('esvazia o histórico e reinicia a numeração', () => {
    const historico = preencher(criarHistoricoCalculos(), 3);

    historico.limpar();

    assert.equal(historico.total(), 0);
    assert.deepEqual(historico.listarUltimos(null), []);
    assert.equal(historico.append('2+3', '5').indice, 1);
    assert.equal(historico.total(), 1);
  });

  test('pode ser chamado num histórico já vazio', () => {
    const historico = criarHistoricoCalculos();

    historico.limpar();

    assert.equal(historico.total(), 0);
    assert.deepEqual(historico.listarUltimos(null), []);
  });
});

describe('Histórico restrito à sessão ativa', () => {
  test('cada sessão arranca com um histórico vazio', () => {
    const sessaoAnterior = preencher(criarHistoricoCalculos(), 3);

    const sessaoNova = criarHistoricoCalculos();

    assert.equal(sessaoAnterior.total(), 3);
    assert.equal(sessaoNova.total(), 0);
    assert.deepEqual(sessaoNova.listarUltimos(null), []);
    assert.notEqual(sessaoAnterior, sessaoNova);
  });

  test('instâncias distintas não partilham estado', () => {
    const primeira = criarHistoricoCalculos();
    const segunda = criarHistoricoCalculos();

    primeira.append('2+3', '5');
    segunda.append('7*6', '42');

    assert.deepEqual(
      primeira.listarUltimos(null).map((entrada) => entrada.expressao),
      ['2+3'],
    );
    assert.deepEqual(
      segunda.listarUltimos(null).map((entrada) => entrada.expressao),
      ['7*6'],
    );
  });

  test('registar cálculos não escreve no sistema de ficheiros nem no ambiente', async () => {
    const variaveisAntes = JSON.stringify(process.env);

    const historico = preencher(criarHistoricoCalculos(), 5);

    assert.equal(historico.total(), 5);
    assert.equal(JSON.stringify(process.env), variaveisAntes);
  });

  test('o módulo não depende de fs nem de variáveis de ambiente', async () => {
    const fontes = await Promise.all(
      ['entrada-historico.js', 'historico-calculos.js'].map((ficheiro) =>
        readFile(new URL(`../../src/historico/${ficheiro}`, import.meta.url), 'utf8'),
      ),
    );

    for (const fonte of fontes) {
      assert.doesNotMatch(fonte, /node:fs/);
      assert.doesNotMatch(fonte, /process\.env/);
    }
  });
});
