import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';

import { EMPTY_INPUT, FAREWELL, MENU, PROMPT, WELCOME } from '../src/cli/messages.js';
import { runCli } from '../src/cli/run.js';
import { CalculatorSession } from '../src/cli/session.js';

/** Output em memória, injetável na sessão. */
function createOutput() {
  const chunks = [];
  return {
    async: false,
    chunks,
    write(chunk) {
      chunks.push(chunk);
      return true;
    },
    text() {
      return chunks.join('');
    },
    results() {
      return chunks.filter((chunk) => chunk.startsWith('Resultado:')).map((chunk) => chunk.trim());
    },
  };
}

describe('sessão: arranque e menu', () => {
  it('apresenta boas-vindas e o menu com sintaxe e comando de encerramento', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    assert.equal(session.active, true);
    assert.match(output.text(), new RegExp(WELCOME));
    assert.ok(output.text().includes(MENU));
    assert.ok(output.text().includes('soma <a> <b>'));
    assert.ok(output.text().includes('divisao <a> <b>'));
    assert.ok(output.text().includes('sair'));
    assert.ok(output.text().includes('exit | quit'));
    assert.ok(output.text().includes('ajuda'));
  });

  it('reimprime o menu quando é pedido ajuda a meio da sessão', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    session.handleLine('soma 1 2');
    session.handleLine('ajuda');

    const occurrences = output.text().split(MENU).length - 1;
    assert.equal(occurrences, 2);
    assert.equal(session.active, true);
  });
});

describe('sessão: cálculos consecutivos', () => {
  it('calcula, mostra o resultado e mantém a sessão ativa', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('soma 2 3');

    assert.equal(outcome.action, 'result');
    assert.equal(outcome.value, 5);
    assert.equal(session.active, true);
    assert.ok(output.text().includes('Resultado: 5'));
  });

  it('permite N cálculos consecutivos numa única execução', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const script = [
      ['soma 2 3', 5],
      ['multiplicacao 4 5', 20],
      ['subtracao 10 2', 8],
      ['divisao 9 3', 3],
      ['soma 0.1 0.2', 0.3],
    ];

    for (const [line, expected] of script) {
      const outcome = session.handleLine(line);
      assert.equal(outcome.action, 'result', `linha: ${line}`);
      assert.equal(outcome.value, expected, `linha: ${line}`);
      assert.equal(session.active, true, `linha: ${line}`);
    }

    assert.equal(session.results.length, script.length);
    assert.deepEqual(output.results(), [
      'Resultado: 5',
      'Resultado: 20',
      'Resultado: 8',
      'Resultado: 3',
      'Resultado: 0.3',
    ]);
  });
});

describe('sessão: entradas inválidas mantêm a sessão ativa', () => {
  it('informa entrada vazia sem executar cálculo', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('   ');

    assert.equal(outcome.action, 'continue');
    assert.equal(session.active, true);
    assert.equal(session.results.length, 0);
    assert.ok(output.text().includes(EMPTY_INPUT));
  });

  it('devolve mensagem objetiva para comando desconhecido', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('xpto 1 2');

    assert.equal(outcome.action, 'error');
    assert.equal(outcome.parsed.reason, 'unknown_command');
    assert.ok(output.text().includes('Comando inválido: "xpto"'));
    assert.equal(session.active, true);
  });

  it('devolve mensagem objetiva para operandos inválidos', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('soma abc 1');

    assert.equal(outcome.action, 'error');
    assert.equal(outcome.parsed.reason, 'invalid_operand');
    assert.ok(output.text().includes('Operando inválido: "abc"'));
    assert.equal(session.active, true);
  });

  it('devolve mensagem objetiva para número de operandos inválido', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('soma 1');

    assert.equal(outcome.action, 'error');
    assert.equal(outcome.parsed.reason, 'invalid_arity');
    assert.ok(output.text().includes('Número de operandos inválido'));
    assert.equal(session.active, true);
  });

  it('reporta erro de domínio (divisão por zero) e continua a aceitar comandos', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const failed = session.handleLine('divisao 1 0');
    assert.equal(failed.action, 'error');
    assert.equal(failed.error.code, 'DIVISION_BY_ZERO');
    assert.ok(output.text().includes('divisão por zero'));
    assert.equal(session.active, true);
    assert.equal(session.results.length, 0);

    const ok = session.handleLine('divisao 9 3');
    assert.equal(ok.action, 'result');
    assert.equal(ok.value, 3);
  });

  it('não termina a sessão perante falha inesperada do cálculo', () => {
    const output = createOutput();
    const session = new CalculatorSession({
      output,
      calculation: () => {
        throw new Error('falha interna');
      },
    }).start();

    const outcome = session.handleLine('soma 1 2');

    assert.equal(outcome.action, 'error');
    assert.equal(session.active, true);
    assert.ok(output.text().includes('A sessão continua ativa'));
  });
});

describe('sessão: encerramento controlado', () => {
  it('apresenta despedida e devolve código 0 no comando de encerramento', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    const outcome = session.handleLine('sair');

    assert.equal(outcome.action, 'exit');
    assert.equal(outcome.exitCode, 0);
    assert.equal(session.exitCode, 0);
    assert.equal(session.active, false);
    assert.ok(output.text().includes(FAREWELL));
  });

  it('aceita os aliases do comando de encerramento', () => {
    for (const line of ['sair', 'exit', 'quit']) {
      const output = createOutput();
      const session = new CalculatorSession({ output }).start();

      const outcome = session.handleLine(line);

      assert.equal(outcome.action, 'exit', `linha: ${line}`);
      assert.equal(outcome.exitCode, 0, `linha: ${line}`);
      assert.ok(output.text().includes(FAREWELL), `linha: ${line}`);
    }
  });

  it('ignora linhas depois do encerramento e não repete a despedida', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    session.handleLine('sair');
    const after = session.handleLine('soma 2 3');

    assert.equal(after.action, 'inactive');
    assert.equal(output.text().split(FAREWELL).length - 1, 1);
    assert.equal(session.results.length, 0);
  });

  it('finish é idempotente para não duplicar a despedida no fim do input', () => {
    const output = createOutput();
    const session = new CalculatorSession({ output }).start();

    session.handleLine('sair');
    session.finish();
    session.finish();

    assert.equal(output.text().split(FAREWELL).length - 1, 1);
  });
});

describe('sessão: prompt em modo interativo', () => {
  it('escreve o prompt apenas quando a sessão é interativa', () => {
    const plain = createOutput();
    new CalculatorSession({ output: plain }).start();
    assert.equal(plain.text().includes(PROMPT), false);

    const interactive = createOutput();
    new CalculatorSession({ output: interactive, interactive: true }).start();
    assert.equal(interactive.text().endsWith(PROMPT), true);
  });
});

describe('runCli: ciclo de vida do processo', () => {
  it('calcula, encerra com código 0 e liberta o input', async () => {
    const input = new PassThrough();
    const output = createOutput();
    const exitCodes = [];

    const { rl } = runCli({
      input,
      output,
      setExitCode: (code) => exitCodes.push(code),
    });

    const closed = new Promise((resolve) => rl.on('close', resolve));
    input.write('soma 2 3\n');
    input.write('sair\n');
    await closed;

    assert.ok(output.text().includes(WELCOME));
    assert.ok(output.text().includes('Resultado: 5'));
    assert.ok(output.text().includes(FAREWELL));
    assert.deepEqual(exitCodes, [0]);
    assert.equal(input.listenerCount('data'), 0, 'input deve ficar sem listeners após o encerramento');
  });

  it('encerra com código 0 quando o input termina sem comando de saída', async () => {
    const input = new PassThrough();
    const output = createOutput();
    const exitCodes = [];

    const { rl } = runCli({ input, output, setExitCode: (code) => exitCodes.push(code) });

    const closed = new Promise((resolve) => rl.on('close', resolve));
    input.end('soma 1 1\n');
    await closed;

    assert.ok(output.text().includes('Resultado: 2'));
    assert.deepEqual(exitCodes, [0]);
  });
});
