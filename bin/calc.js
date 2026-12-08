#!/usr/bin/env node
import { executarSessao } from '../src/cli.js';

const { codigoSaida } = await executarSessao();

if (codigoSaida !== 0) {
  process.exitCode = codigoSaida;
}
