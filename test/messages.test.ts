import { describe, expect, it } from 'vitest';

import { cliError } from '../src/cli/errors.js';
import * as messages from '../src/cli/messages.js';
import { OPERATIONS } from '../src/domain/operations.js';

describe('menu de ajuda', () => {
  const menu = messages.help();

  it('lista todas as operações com sintaxe e exemplo', () => {
    for (const operation of OPERATIONS) {
      expect(menu).toContain(operation.usage);
      expect(menu).toContain(operation.example);
    }
  });

  it('indica a sintaxe geral e o comando de encerramento', () => {
    expect(menu).toContain(messages.GENERIC_SYNTAX);
    expect(menu).toContain('sair');
    expect(menu).toContain('exit');
    expect(menu).toContain('quit');
  });
});

describe('mensagens de erro', () => {
  it('identifica comando desconhecido e indica a sintaxe correta', () => {
    const message = messages.formatError(cliError('UNKNOWN_COMMAND', { token: 'potencia' }));
    expect(message).toContain('Erro:');
    expect(message).toContain('comando desconhecido');
    expect(message).toContain('"potencia"');
    expect(message).toContain(messages.GENERIC_SYNTAX);
    expect(message).toContain(messages.GENERIC_EXAMPLE);
  });

  it('indica a sintaxe da operação quando faltam operandos', () => {
    const message = messages.formatError(cliError('MISSING_ARGUMENTS', { operation: 'add' }));
    expect(message).toContain('faltam operandos');
    expect(message).toContain('soma <operando1> <operando2>');
    expect(message).toContain('soma 2 3');
  });

  it('identifica operandos inválidos e argumentos a mais', () => {
    const invalid = messages.formatError(
      cliError('INVALID_OPERAND', { operation: 'divide', token: 'abc' }),
    );
    expect(invalid).toContain('operando inválido');
    expect(invalid).toContain('"abc"');
    expect(invalid).toContain('divisao <dividendo> <divisor>');

    const tooMany = messages.formatError(
      cliError('TOO_MANY_ARGUMENTS', { operation: 'add', token: '9' }),
    );
    expect(tooMany).toContain('argumentos a mais');
    expect(tooMany).toContain('"9"');
    expect(tooMany).toContain('soma <operando1> <operando2>');
  });

  it('tem mensagem específica para divisão por zero', () => {
    const message = messages.formatError(cliError('DIVISION_BY_ZERO', { operation: 'divide' }));
    expect(message).toContain('divisão por zero');
    expect(message).toContain('divisao <dividendo> <divisor>');
  });

  it('informa entrada vazia sem sugerir cálculo', () => {
    const message = messages.formatError(cliError('EMPTY_INPUT'));
    expect(message).toContain('entrada vazia');
    expect(message).toContain('ajuda');
  });

  it('tem mensagem genérica para falhas inesperadas', () => {
    expect(messages.formatError(cliError('UNEXPECTED_ERROR'))).toContain('sessão continua activa');
  });
});

describe('apresentação de resultados', () => {
  it('mostra a operação e o resultado', () => {
    expect(messages.formatResult('add', 2, 3, 5)).toBe('Resultado: 2 + 3 = 5');
    expect(messages.formatResult('divide', 10, 4, 2.5)).toBe('Resultado: 10 ÷ 4 = 2.5');
  });

  it('evita ruído de vírgula flutuante', () => {
    expect(messages.formatResult('add', 0.1, 0.2, 0.1 + 0.2)).toBe('Resultado: 0.1 + 0.2 = 0.3');
  });
});
