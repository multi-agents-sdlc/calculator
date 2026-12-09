import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  EXIT_OPTION,
  MENU_ITEMS,
  createSession,
  formatResult,
  menuText,
  parseOperand,
} from '../src/session.js';

/**
 * Cria uma sessão com captura de output e helpers de teste.
 */
function setupSession() {
  const lines = [];
  const session = createSession({ write: (text) => lines.push(text) });
  session.start();
  return {
    session,
    /** Output acumulado desde o último reset. */
    output: () => lines.join(''),
    /** Limpa o buffer de output sem recriar a sessão. */
    reset: () => {
      lines.length = 0;
    },
  };
}

describe('menu', () => {
  it('apresenta as cinco opções exigidas', () => {
    const text = menuText();
    assert.match(text, /Adição/);
    assert.match(text, /Subtração/);
    assert.match(text, /Multiplicação/);
    assert.match(text, /Divisão/);
    assert.match(text, /Sair/);
    assert.deepEqual(
      MENU_ITEMS.map((item) => item.option),
      ['1', '2', '3', '4', EXIT_OPTION],
    );
  });

  it('mostra o menu ao arrancar', () => {
    const { output } = setupSession();
    assert.match(output(), /Calculadora/);
    assert.match(output(), /1\) Adição/);
    assert.match(output(), /Opção: $/);
  });
});

describe('adição no fluxo da calculadora', () => {
  it('soma 2 e 3 e apresenta 5', () => {
    const { session, output } = setupSession();

    session.submit('1');
    session.submit('2');
    const result = session.submit('3');

    assert.equal(result.status, 'running');
    assert.match(output(), /Resultado: 5/);
  });

  it('soma valores negativos', () => {
    const { session, output } = setupSession();

    session.submit('1');
    session.submit('-7');
    session.submit('-3');

    assert.match(output(), /Resultado: -10/);
  });

  it('soma com zero', () => {
    const { session, output } = setupSession();

    session.submit('1');
    session.submit('0');
    session.submit('0');

    assert.match(output(), /Resultado: 0/);
  });
});

describe('subtração no fluxo da calculadora', () => {
  it('subtrai 7 e 2 e apresenta 5', () => {
    const { session, output } = setupSession();

    session.submit('2');
    session.submit('7');
    session.submit('2');

    assert.match(output(), /Resultado: 5/);
  });

  it('subtrai valores negativos', () => {
    const { session, output } = setupSession();

    session.submit('2');
    session.submit('-1');
    session.submit('-4');

    assert.match(output(), /Resultado: 3/);
  });

  it('subtrai com zero', () => {
    const { session, output } = setupSession();

    session.submit('2');
    session.submit('0');
    session.submit('4');

    assert.match(output(), /Resultado: -4/);
  });

  it('volta ao menu e permite várias operações seguidas', () => {
    const { session, output } = setupSession();

    session.submit('1');
    session.submit('2');
    session.submit('3');
    session.submit('2');
    session.submit('10');
    session.submit('4');

    assert.match(output(), /Resultado: 5/);
    assert.match(output(), /Resultado: 6/);
  });
});

describe('entradas inválidas', () => {
  it('rejeita uma opção de menu inválida sem terminar', () => {
    const { session, output, reset } = setupSession();

    const option = session.submit('9');
    assert.equal(option.status, 'running');
    assert.match(output(), /Erro: opção "9" inválida/);

    reset();
    session.submit('1');
    session.submit('2');
    session.submit('3');
    assert.match(output(), /Resultado: 5/);
  });

  it('rejeita um operando inválido e volta a pedir o mesmo número', () => {
    const { session, output, reset } = setupSession();

    session.submit('1');
    reset();
    session.submit('abc');
    assert.match(output(), /não é um número válido/);
    assert.match(output(), /Primeiro número: $/);

    reset();
    session.submit('2');
    session.submit('3');
    assert.doesNotMatch(output(), /não é um número válido/);
    assert.match(output(), /Resultado: 5/);
  });

  it('mantém o primeiro operando quando o segundo é inválido', () => {
    const { session, output, reset } = setupSession();

    session.submit('2');
    session.submit('7');
    reset();
    session.submit('   ');
    session.submit('2');

    assert.match(output(), /não é um número válido/);
    assert.match(output(), /Resultado: 5/);
  });
});

describe('divisão por zero', () => {
  it('mostra erro claro e mantém a aplicação disponível', () => {
    const { session, output, reset } = setupSession();

    session.submit('4');
    session.submit('5');
    reset();
    const result = session.submit('0');

    assert.equal(result.status, 'running');
    assert.match(output(), /Erro: não é possível dividir por zero/);
    assert.match(output(), /Calculadora/);
    assert.doesNotMatch(output(), /Resultado:/);

    reset();
    session.submit('1');
    session.submit('2');
    session.submit('3');
    assert.match(output(), /Resultado: 5/);
  });
});

describe('saída', () => {
  it('termina sem erro quando o utilizador escolhe Sair', () => {
    const { session, output } = setupSession();

    const result = session.submit(EXIT_OPTION);

    assert.equal(result.status, 'exited');
    assert.equal(session.hasExited, true);
    assert.match(output(), /Até breve/);
  });

  it('ignora entradas posteriores depois de sair', () => {
    const { session, output, reset } = setupSession();

    session.submit(EXIT_OPTION);
    reset();
    const result = session.submit('1');

    assert.equal(result.status, 'exited');
    assert.equal(output(), '');
  });
});

describe('parsing e formatação', () => {
  it('aceita inteiros, decimais, separador vírgula e notação científica', () => {
    assert.equal(parseOperand('42'), 42);
    assert.equal(parseOperand(' -3.5 '), -3.5);
    assert.equal(parseOperand('1,5'), 1.5);
    assert.equal(parseOperand('1e3'), 1000);
  });

  it('rejeita entradas não numéricas', () => {
    for (const value of ['', '  ', 'abc', '1.2.3', '--3', '1e999', null, undefined]) {
      assert.equal(parseOperand(value), null, `esperava null para ${String(value)}`);
    }
  });

  it('formata resultados inteiros e decimais', () => {
    assert.equal(formatResult(5), '5');
    assert.equal(formatResult(-2), '-2');
    assert.equal(formatResult(0), '0');
    assert.equal(formatResult(2.5), '2.5');
  });
});
