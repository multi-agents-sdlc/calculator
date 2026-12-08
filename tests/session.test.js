import test from 'node:test';
import assert from 'node:assert/strict';

import { History, LIMITE_APRESENTACAO } from '../src/history.js';
import {
  Session,
  formatarEntradaHistorico,
  MENSAGEM_AJUDA,
  MENSAGEM_ERRO_UTILIZACAO,
  MENSAGEM_HISTORICO_VAZIO,
} from '../src/session.js';
import { MSG_DIVISAO_ZERO, MSG_SINTAXE } from '../src/evaluator.js';

/**
 * Corre uma sequência de linhas numa sessão e devolve os resultados obtidos.
 * @param {string[]} linhas
 * @param {Session} [sessao]
 */
function correr(linhas, sessao = new Session()) {
  return linhas.map((linha) => sessao.processar(linha));
}

test('sessão: cálculo bem-sucedido é registado no histórico', () => {
  const sessao = new Session();

  const resultado = sessao.processar('2+3');

  assert.equal(resultado.saida, '5');
  assert.equal(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 1);
  assert.deepEqual({ ...sessao.history.entradas()[0] }, { indice: 1, expressao: '2+3', resultado: '5' });
});

test('sessão: dois cálculos ficam em posições cronológicas sucessivas', () => {
  const sessao = new Session();

  correr(['2+3', '10/4'], sessao);

  assert.deepEqual(
    sessao.history.entradas().map((entrada) => entrada.indice),
    [1, 2],
  );
  assert.deepEqual(
    sessao.history.entradas().map((entrada) => entrada.expressao),
    ['2+3', '10/4'],
  );
});

test('sessão: expressão com erro de sintaxe não é registada e mantém a mensagem', () => {
  const sessao = new Session();
  correr(['2+3', '3+3'], sessao);
  const antes = sessao.history.entradas();

  const resultado = sessao.processar('2+*3');

  assert.equal(resultado.saida, MSG_SINTAXE, 'a mensagem de erro atual mantém-se inalterada');
  assert.notEqual(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 2, 'nenhuma entrada é adicionada ao histórico');
  assert.deepEqual(sessao.history.entradas(), antes, 'o histórico existente não é corrompido');
});

test('sessão: divisão por zero não é registada e mantém a mensagem', () => {
  const sessao = new Session();
  correr(['2+3'], sessao);

  const resultado = sessao.processar('1/0');

  assert.equal(resultado.saida, MSG_DIVISAO_ZERO);
  assert.notEqual(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 1);
  assert.deepEqual(
    sessao.history.entradas().map((entrada) => entrada.expressao),
    ['2+3'],
  );
});

test('sessão: erro depois de cálculo válido não altera a listagem seguinte', () => {
  const sessao = new Session();
  correr(['2+3', '4+4'], sessao);
  sessao.processar('abc');
  sessao.processar('1/0');

  const listagem = sessao.processar('history');

  assert.equal(listagem.codigoSaida, 0);
  assert.equal(listagem.saida, '1: 2+3 = 5\n2: 4+4 = 8');
});

test('sessão: history em sessão sem cálculos apresenta mensagem e código 0', () => {
  const sessao = new Session();

  const resultado = sessao.processar('history');

  assert.equal(resultado.saida, MENSAGEM_HISTORICO_VAZIO);
  assert.equal(MENSAGEM_HISTORICO_VAZIO, 'Sem cálculos registados nesta sessão.');
  assert.equal(resultado.codigoSaida, 0);
});

test('sessão: history lista por ordem cronológica crescente, numerado a partir de 1', () => {
  const sessao = new Session();
  correr(['2+3', '4+4', '10/2'], sessao);

  const resultado = sessao.processar('history');

  assert.equal(resultado.codigoSaida, 0);
  assert.deepEqual(resultado.saida.split('\n'), [
    '1: 2+3 = 5',
    '2: 4+4 = 8',
    '3: 10/2 = 5',
  ]);
});

test('sessão: history sem argumentos trunca nas 20 entradas mais recentes com aviso', () => {
  const sessao = new Session();
  const total = LIMITE_APRESENTACAO + 5;
  for (let i = 1; i <= total; i += 1) {
    sessao.processar(`1+${i}`);
  }

  const resultado = sessao.processar('history');
  const linhas = resultado.saida.split('\n');

  assert.equal(resultado.codigoSaida, 0);
  assert.equal(linhas.length, LIMITE_APRESENTACAO + 1, 'aviso + 20 entradas');
  assert.match(linhas[0], /^\(5 entradas anteriores não apresentadas\.\)$/);
  assert.equal(linhas[1], '6: 1+6 = 7', 'numeração original preservada');
  assert.equal(linhas.at(-1), '25: 1+25 = 26');
});

test('sessão: history não apresenta aviso quando tudo cabe no limite', () => {
  const sessao = new Session();
  for (let i = 1; i <= LIMITE_APRESENTACAO; i += 1) {
    sessao.processar(`1+${i}`);
  }

  const linhas = sessao.processar('history').saida.split('\n');

  assert.equal(linhas.length, LIMITE_APRESENTACAO);
  assert.equal(linhas[0], '1: 1+1 = 2');
});

test('sessão: history N apresenta apenas as N entradas mais recentes com numeração original', () => {
  const sessao = new Session();
  correr(['2+3', '4+4', '10/2', '7-7', '9*9'], sessao);

  const resultado = sessao.processar('history 3');

  assert.equal(resultado.codigoSaida, 0);
  assert.deepEqual(resultado.saida.split('\n'), ['3: 10/2 = 5', '4: 7-7 = 0', '5: 9*9 = 81']);
});

test('sessão: history N maior que o total apresentado mostra tudo o que existe', () => {
  const sessao = new Session();
  correr(['2+3', '4+4'], sessao);

  const resultado = sessao.processar('history 10');

  assert.deepEqual(resultado.saida.split('\n'), ['1: 2+3 = 5', '2: 4+4 = 8']);
});

test('sessão: comandos de consulta não são registados no histórico', () => {
  const sessao = new Session();
  correr(['2+3'], sessao);

  sessao.processar('history');
  sessao.processar('history 1');
  sessao.processar('help');

  assert.equal(sessao.history.total(), 1, 'os comandos de consulta não entram no histórico');
  assert.deepEqual(
    sessao.history.entradas().map((entrada) => entrada.expressao),
    ['2+3'],
  );
});

test('sessão: resposta imediata e listagem usam a mesma formatação', () => {
  const sessao = new Session();
  const expressoes = ['2+3', '0.1+0.2', '10/4', '2*(3+4)', '-5+2', '7-7'];

  const respostas = expressoes.map((expressao) => sessao.processar(expressao).saida);
  const linhas = sessao.processar('history').saida.split('\n');

  assert.equal(linhas.length, expressoes.length);
  linhas.forEach((linha, i) => {
    assert.equal(
      linha,
      formatarEntradaHistorico({ indice: i + 1, expressao: expressoes[i], resultado: respostas[i] }),
      `formatação divergente para "${expressoes[i]}"`,
    );
    assert.ok(
      linha.endsWith(`= ${respostas[i]}`),
      `o resultado listado deve ser exatamente o devolvido na resposta imediata (${respostas[i]})`,
    );
  });
});

test('sessão: listagem não recalcula a expressão, usa o resultado registado', () => {
  const sessao = new Session();
  sessao.processar('2+3');
  // Registo com um texto que jamais seria produzido por recálculo de "2+3".
  sessao.history.adicionar('2+3', '5 (arredondado)');

  const linhas = sessao.processar('history').saida.split('\n');

  assert.equal(linhas[0], '1: 2+3 = 5');
  assert.equal(linhas[1], '2: 2+3 = 5 (arredondado)');
});

test('sessão: argumentos inválidos de history devolvem erro de utilização', () => {
  const casos = ['history abc', 'history -1', 'history 0', 'history 1.5', 'history 1 2'];

  for (const caso of casos) {
    const sessao = new Session();
    correr(['2+3'], sessao);
    const antes = sessao.history.entradas();

    const resultado = sessao.processar(caso);

    assert.notEqual(resultado.codigoSaida, 0, `"${caso}" deve terminar com código diferente de 0`);
    assert.equal(resultado.saida, MENSAGEM_ERRO_UTILIZACAO, `mensagem de utilização para "${caso}"`);
    assert.deepEqual(sessao.history.entradas(), antes, `"${caso}" não pode alterar o histórico`);
  }
});

test('sessão: help é apresentado sem argumentos inválidos e não afeta o histórico', () => {
  const sessao = new Session();
  correr(['2+3'], sessao);

  const resultado = sessao.processar('help');

  assert.equal(resultado.saida, MENSAGEM_AJUDA);
  assert.equal(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 1);
});

test('sessão: sair termina a sessão sem registar nada', () => {
  const sessao = new Session();

  const resultado = sessao.processar('sair');

  assert.equal(resultado.terminar, true);
  assert.equal(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 0);
});

test('sessão: linha vazia não produz saída nem entradas', () => {
  const sessao = new Session();

  const resultado = sessao.processar('   ');

  assert.equal(resultado.saida, '');
  assert.equal(resultado.codigoSaida, 0);
  assert.equal(sessao.history.total(), 0);
});

test('sessão: uma nova sessão começa sempre vazia (isolamento)', () => {
  const partilhado = new History();
  const primeira = new Session({ history: partilhado });
  correr(['2+3', '4+4'], primeira);
  assert.equal(primeira.history.total(), 2);

  const segunda = new Session({ history: partilhado });

  assert.equal(segunda.history.total(), 0, 'a nova sessão não herda cálculos de execuções anteriores');
  assert.equal(segunda.processar('history').saida, MENSAGEM_HISTORICO_VAZIO);

  segunda.processar('9*9');
  assert.equal(segunda.history.total(), 1);
  assert.deepEqual(
    segunda.history.entradas().map((entrada) => entrada.indice),
    [1],
    'a numeração recomeça em 1 na nova sessão',
  );
});

test('sessão: duas sessões distintas não partilham histórico', () => {
  const primeira = new Session();
  const segunda = new Session();

  primeira.processar('2+3');

  assert.equal(primeira.history.total(), 1);
  assert.equal(segunda.history.total(), 0);
  assert.equal(segunda.processar('history').saida, MENSAGEM_HISTORICO_VAZIO);
});

test('sessão: histórico é determinístico em execuções repetidas', () => {
  const executarRoteiro = () => {
    const sessao = new Session();
    const saidas = correr(['2+3', '1/0', '10/4', 'history 2', 'history', 'sair'], sessao).map(
      (resultado) => `${resultado.codigoSaida}|${resultado.saida}`,
    );
    return saidas.join('\n---\n');
  };

  assert.equal(executarRoteiro(), executarRoteiro());
});
