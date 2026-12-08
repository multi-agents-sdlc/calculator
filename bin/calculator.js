#!/usr/bin/env node
import { createInterface } from 'node:readline';
import { createSession } from '../src/calculator/session.js';
import { DEFAULT_HISTORY_LIMIT } from '../src/calculator/history.js';
import { processLine } from '../src/cli/commands.js';

const parsedLimit = Number(process.env.CALCULATOR_HISTORY_LIMIT);
const limit =
  Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : DEFAULT_HISTORY_LIMIT;

const session = createSession();

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '> ',
  terminal: process.stdin.isTTY === true,
});

rl.prompt();

rl.on('line', (line) => {
  const { output, exit } = processLine(line, { session, limit });

  if (output) {
    process.stdout.write(output);
  }

  if (exit) {
    rl.close();
    return;
  }

  rl.prompt();
});

rl.on('close', () => {
  session.end();
  process.stdout.write('\n');
});
