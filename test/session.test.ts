import { describe, expect, it } from 'vitest';

import * as messages from '../src/cli/messages.js';
import { EXIT_SUCCESS, CalculatorSession, runSession } from '../src/cli/session.js';

async function* toLines(lines: readonly string[]): AsyncGenerator<string> {
  for (const line of lines) {
    yield line;
  }
}

function createOutput(): { chunks: string[]; write: (chunk: string) => void; text: () => string } {
  const chunks: string[] = [];
  return {
    chunks,
    write: (chunk: string) => {
      chunks.push(chunk);
    },
    text: () => chunks.join('\n'),
  };
}

describe('CalculatorSession', () => {
  it('arranca com boas-vindas e menu de ajuda', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);

    session.start();

    expect(output.text()).toContain(messages.welcome());
    expect(output.text()).toContain(messages.help());
    expect(session.hasFinished).toBe(false);
  });

  it('apresenta o resultado e mantém a sessão activa', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    expect(session.handleLine('soma 2 3')).toBe('continue');

    expect(output.text()).toContain('Resultado: 2 + 3 = 5');
    expect(session.hasFinished).toBe(false);
  });

  it('permite N cálculos consecutivos na mesma sessão', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    const inputs = ['soma 1 1', 'subtracao 5 2', 'multiplicacao 3 4', 'divisao 9 3', 'soma 10 5'];
    for (const input of inputs) {
      expect(session.handleLine(input)).toBe('continue');
    }

    const text = output.text();
    expect(text).toContain('Resultado: 1 + 1 = 2');
    expect(text).toContain('Resultado: 5 - 2 = 3');
    expect(text).toContain('Resultado: 3 × 4 = 12');
    expect(text).toContain('Resultado: 9 ÷ 3 = 3');
    expect(text).toContain('Resultado: 10 + 5 = 15');
    expect(session.hasFinished).toBe(false);
  });

  it('não termina a sessão após erros de input', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    expect(session.handleLine('potencia 2 3')).toBe('continue');
    expect(session.handleLine('soma 2')).toBe('continue');
    expect(session.handleLine('soma dois tres')).toBe('continue');
    expect(session.handleLine('soma 1 2 3')).toBe('continue');
    expect(session.handleLine('   ')).toBe('continue');

    const text = output.text();
    expect(text).toContain('comando desconhecido');
    expect(text).toContain('faltam operandos');
    expect(text).toContain('operando inválido');
    expect(text).toContain('argumentos a mais');
    expect(text).toContain('entrada vazia');
    expect(session.hasFinished).toBe(false);
  });

  it('processa o cálculo seguinte depois de uma sequência de erros', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    session.handleLine('xpto');
    session.handleLine('divisao 1 0');
    expect(session.handleLine('soma 4 6')).toBe('continue');

    expect(output.text()).toContain('Resultado: 4 + 6 = 10');
    expect(session.hasFinished).toBe(false);
  });

  it('informa divisão por zero e continua activa', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    expect(session.handleLine('divisao 10 0')).toBe('continue');

    expect(output.text()).toContain('divisão por zero não é permitida');
    expect(output.text()).toContain('divisao <dividendo> <divisor>');
    expect(session.hasFinished).toBe(false);
  });

  it('apresenta nova ajuda a pedido e continua activa', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    expect(session.handleLine('ajuda')).toBe('continue');
    expect(output.chunks.filter((chunk) => chunk === messages.help())).toHaveLength(2);
  });

  it('apresenta despedida e sinaliza o fim no comando de encerramento', () => {
    const output = createOutput();
    const session = new CalculatorSession(output.write);
    session.start();

    expect(session.handleLine('sair')).toBe('exit');
    expect(output.text()).toContain(messages.FAREWELL);
    expect(session.hasFinished).toBe(true);
    // Linhas posteriores deixam de ser processadas.
    expect(session.handleLine('soma 1 1')).toBe('exit');
    expect(output.text()).not.toContain('Resultado:');
  });
});

describe('runSession', () => {
  it('devolve 0 e pára quando o utilizador encerra', async () => {
    const output = createOutput();

    const code = await runSession(toLines(['soma 2 3', 'exit', 'soma 9 9']), output.write);

    expect(code).toBe(EXIT_SUCCESS);
    expect(output.text()).toContain('Resultado: 2 + 3 = 5');
    expect(output.text()).toContain(messages.FAREWELL);
    // A linha após o comando de encerramento não é consumida.
    expect(output.text()).not.toContain('Resultado: 9 + 9 = 18');
  });

  it('devolve 0 quando o input termina sem comando de encerramento', async () => {
    const output = createOutput();

    const code = await runSession(toLines(['soma 1 1']), output.write);

    expect(code).toBe(EXIT_SUCCESS);
    expect(output.text()).toContain('Resultado: 1 + 1 = 2');
    expect(output.text()).toContain(messages.END_OF_INPUT);
  });

  it('corre vários cálculos e erros numa única execução', async () => {
    const output = createOutput();
    const lines = [
      'soma 2 3',
      'comando-invalido',
      '',
      'divisao 1 0',
      'multiplicacao 2 4',
      'quero-parar',
      'sair',
    ];

    const code = await runSession(toLines(lines), output.write);

    expect(code).toBe(EXIT_SUCCESS);

    const text = output.text();
    expect(text).toContain('Resultado: 2 + 3 = 5');
    expect(text).toContain('comando desconhecido "comando-invalido"');
    expect(text).toContain('entrada vazia');
    expect(text).toContain('divisão por zero não é permitida');
    expect(text).toContain('Resultado: 2 × 4 = 8');
    expect(text).toContain('comando desconhecido "quero-parar"');
    expect(text).toContain(messages.FAREWELL);
  });

  it('mostra o prompt antes de cada linha quando pedido', async () => {
    const output = createOutput();

    await runSession(toLines(['ajuda', 'sair']), output.write, { prompt: true });

    expect(output.chunks.filter((chunk) => chunk === messages.PROMPT)).toHaveLength(2);
  });

  it('liberta o iterador de input no fim da sessão', async () => {
    let closed = false;

    async function* trackedLines(): AsyncGenerator<string> {
      try {
        yield 'soma 1 2';
        yield 'sair';
      } finally {
        closed = true;
      }
    }

    const output = createOutput();
    const code = await runSession(trackedLines(), output.write);

    expect(code).toBe(EXIT_SUCCESS);
    expect(closed).toBe(true);
  });
});
