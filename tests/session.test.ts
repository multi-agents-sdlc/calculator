import { describe, expect, it } from 'vitest';
import { CalculatorSession, HISTORY_DISPLAY_LIMIT } from '../src/application/session.ts';

function run(session: CalculatorSession, input: string): string[] {
  return [...session.handleInput(input).lines];
}

describe('registar cálculos da sessão', () => {
  it('regista expressão, resultado e posição sequencial', () => {
    const session = new CalculatorSession();

    expect(run(session, '2+2')).toEqual(['4']);
    expect(run(session, '5 * 3')).toEqual(['15']);

    expect(session.records).toEqual([
      { position: 1, expression: '2+2', result: '4' },
      { position: 2, expression: '5 * 3', result: '15' },
    ]);
    expect(session.lastResult).toBe('15');
  });

  it('não regista cálculos com erro nem altera o último resultado', () => {
    const session = new CalculatorSession();
    run(session, '7+1');

    const lines = run(session, '1/0');

    expect(lines).toEqual(['Erro: divisão por zero']);
    expect(session.recordCount).toBe(1);
    expect(session.lastResult).toBe('8');
  });

  it('mantém o histórico exclusivo da sessão ativa', () => {
    const firstSession = new CalculatorSession();
    run(firstSession, '10+10');
    expect(firstSession.recordCount).toBe(1);

    const secondSession = new CalculatorSession();

    expect(secondSession.recordCount).toBe(0);
    expect(run(secondSession, 'history')).toEqual([
      'Histórico vazio: ainda não foram efetuados cálculos nesta sessão.',
    ]);
  });
});

describe('listagem do histórico', () => {
  it('apresenta os registos por ordem cronológica com posição, expressão e resultado', () => {
    const session = new CalculatorSession();
    run(session, '1+1');
    run(session, '2*3');
    run(session, '10-4');

    expect(run(session, 'history')).toEqual([
      'Histórico (3 registos):',
      '1) 1+1 = 2',
      '2) 2*3 = 6',
      '3) 10-4 = 6',
    ]);
  });

  it('não altera o estado da sessão quando a listagem é pedida', () => {
    const session = new CalculatorSession();
    run(session, '4+4');

    run(session, 'history');

    expect(session.recordCount).toBe(1);
    expect(session.lastResult).toBe('8');
  });

  it('alinha as posições apresentadas com as usadas na consulta individual', () => {
    const session = new CalculatorSession();
    run(session, '2+2');
    run(session, '3+3');

    const [, first, second] = run(session, 'history');

    expect(run(session, 'history 1')).toEqual([`Posição 1: 2+2 = 4`]);
    expect(first).toBe('1) 2+2 = 4');
    expect(run(session, 'history 2')).toEqual([`Posição 2: 3+3 = 6`]);
    expect(second).toBe('2) 3+3 = 6');
  });

  it('limita a listagem aos registos mais recentes e indica o total', () => {
    const session = new CalculatorSession();
    const total = HISTORY_DISPLAY_LIMIT + 3;
    for (let index = 1; index <= total; index += 1) {
      run(session, `${index}+0`);
    }

    const lines = run(session, 'history');

    expect(lines).toHaveLength(HISTORY_DISPLAY_LIMIT + 1);
    expect(lines[0]).toBe(
      `Histórico (últimos ${HISTORY_DISPLAY_LIMIT} de ${total} registos):`,
    );
    expect(lines[1]).toBe(`${total - HISTORY_DISPLAY_LIMIT + 1}) ${total - HISTORY_DISPLAY_LIMIT + 1}+0 = ${total - HISTORY_DISPLAY_LIMIT + 1}`);
    expect(lines.at(-1)).toBe(`${total}) ${total}+0 = ${total}`);
  });
});

describe('consulta individual por posição', () => {
  it('imprime a expressão e o resultado do registo indicado', () => {
    const session = new CalculatorSession();
    run(session, '6*7');
    run(session, '8/2');

    expect(run(session, 'history 1')).toEqual(['Posição 1: 6*7 = 42']);
    expect(run(session, 'history 2')).toEqual(['Posição 2: 8/2 = 4']);
  });

  it('aceita a palavra-chave sem distinção de maiúsculas', () => {
    const session = new CalculatorSession();
    run(session, '9-1');

    expect(run(session, 'HISTORY 1')).toEqual(['Posição 1: 9-1 = 8']);
  });

  it('não cria registos nem altera o último resultado apresentado', () => {
    const session = new CalculatorSession();
    run(session, '1+1');
    run(session, '2+2');
    const lastResultBefore = session.lastResult;

    run(session, 'history 1');

    expect(session.recordCount).toBe(2);
    expect(session.lastResult).toBe(lastResultBefore);
    expect(session.records.map((record) => record.result)).toEqual(['2', '4']);
  });

  it('devolve erro claro quando a posição não existe e mantém o histórico', () => {
    const session = new CalculatorSession();
    run(session, '5+5');

    const lines = run(session, 'history 9');

    expect(lines).toEqual([
      'Erro: não existe registo na posição 9. O histórico tem 1 registo (posições 1 a 1).',
    ]);
    expect(session.recordCount).toBe(1);
    expect(session.lastResult).toBe('10');
  });

  it('devolve erro quando o histórico está vazio e a sessão continua utilizável', () => {
    const session = new CalculatorSession();

    expect(run(session, 'history 1')).toEqual([
      'Erro: não existe registo na posição 1. O histórico desta sessão está vazio.',
    ]);
    expect(run(session, '3*3')).toEqual(['9']);
  });

  it.each(['abc', '2.5', '1x', '-', '2 3'])(
    'devolve erro de formato para o argumento %s',
    (argument) => {
      const session = new CalculatorSession();
      run(session, '1+1');

      const [line] = run(session, `history ${argument}`);

      expect(line).toContain('Erro: posição inválida');
      expect(session.recordCount).toBe(1);
      expect(session.lastResult).toBe('2');
      expect(run(session, '2*2')).toEqual(['4']);
    },
  );

  it('rejeita posições fora do intervalo (zero e negativas)', () => {
    const session = new CalculatorSession();
    run(session, '1+2');

    expect(run(session, 'history 0')[0]).toContain('Erro: não existe registo na posição 0');
    expect(run(session, 'history -1')[0]).toContain('Erro: não existe registo na posição -1');
    expect(session.recordCount).toBe(1);
  });

  it('não cria registos ao consultar repetidamente o mesmo registo', () => {
    const session = new CalculatorSession();
    run(session, '2^10');

    run(session, 'history 1');
    run(session, 'history 1');
    run(session, 'history 1');

    expect(session.recordCount).toBe(1);
    expect(session.lastResult).toBe('1024');
  });
});
