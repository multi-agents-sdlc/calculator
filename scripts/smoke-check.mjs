/**
 * Verificação rápida de carregamento dos módulos (o repositório não tem
 * toolchain TypeScript instalada). Corre com `npm run typecheck`.
 *
 * Garante que todos os módulos fazem parse/import e que a API pública devolve
 * os valores esperados — falha com exit code 1 caso contrário.
 */
import assert from 'node:assert/strict';

import { calculate } from '../src/index.js';

assert.equal(calculate('0,1', '+', '0,2').display, '0,3');
assert.equal(calculate('2', '+', '3').display, '5');
assert.equal(calculate('10', '/', '4').display, '2,5');

console.log('smoke-check ok');
