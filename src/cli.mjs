#!/usr/bin/env node
import { createInterface } from 'node:readline/promises';
import process from 'node:process';

import { SUPPORTED_OPERATORS } from './error-catalog.mjs';
import { createCalculatorSession } from './session.mjs';

/**
 * Interface de linha de comandos da calculadora.
 *
 * Demonstra o comportamento esperado pela UI: um erro de validação apresenta
 * uma mensagem amigável e volta a pedir os valores, mantendo a sessão ativa.
 */
async function main() {
  const session = createCalculatorSession();
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  console.log(`Calculadora — operadores suportados: ${SUPPORTED_OPERATORS.join(' ')}`);
  console.log('Escreva "sair" a qualquer momento para terminar.');

  try {
    for (;;) {
      const firstOperand = await rl.question('Primeiro operando: ');
      if (firstOperand.trim().toLowerCase() === 'sair') break;

      const operator = await rl.question(`Operador (${SUPPORTED_OPERATORS.join(' ')}): `);
      if (operator.trim().toLowerCase() === 'sair') break;

      const secondOperand = await rl.question('Segundo operando: ');
      if (secondOperand.trim().toLowerCase() === 'sair') break;

      const outcome = session.submit({ firstOperand, operator, secondOperand });

      if (outcome.ok) {
        console.log(`Resultado: ${outcome.result}`);
      } else {
        console.log(`Não foi possível calcular: ${outcome.message}`);
        console.log('Pode corrigir os valores e tentar novamente.');
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(() => {
  // Nunca expõe detalhes internos ao utilizador final.
  console.log('Ocorreu um problema inesperado. Feche e abra a calculadora novamente.');
  process.exitCode = 1;
});
