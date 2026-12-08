import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { EMPTY_HISTORY_MESSAGE, HISTORY_USAGE_MESSAGE } from '../src/application/history-command.js';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.join(path.resolve(testDirectory, '..'), 'src/cli/index.js');

function createSandbox() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'calculadora-cli-'));
}

function sandboxEnv(sandbox) {
  return {
    ...process.env,
    HOME: sandbox,
    USERPROFILE: sandbox,
    XDG_STATE_HOME: path.join(sandbox, '.local', 'state'),
    XDG_CACHE_HOME: path.join(sandbox, '.cache'),
    XDG_CONFIG_HOME: path.join(sandbox, '.config')
  };
}

function listTree(directory) {
  const entries = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        entries.push(`${full}${path.sep}`);
        walk(full);
      } else {
        entries.push(full);
      }
    }
  };
  walk(directory);
  return entries;
}

function removeSandbox(sandbox) {
  fs.rmSync(sandbox, { recursive: true, force: true });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Corre o CLI do início ao fim (EOF = Ctrl+D) e devolve stdout/exit code. */
function runCliProcess({ cwd, input = '', timeoutMs = 20000 }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath], {
      cwd,
      env: sandboxEnv(cwd),
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('timeout à espera do fim do CLI'));
    }, timeoutMs);

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr });
    });

    child.stdin.end(input);
  });
}

/** Inicia uma sessão interativa com stdin aberto (Ctrl+C/Ctrl+D controlados pelo teste). */
function startInteractiveSession(cwd) {
  const child = spawn(process.execPath, [cliPath], {
    cwd,
    env: sandboxEnv(cwd),
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const state = { stdout: '', stderr: '' };
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    state.stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    state.stderr += chunk;
  });

  const closed = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('timeout à espera da terminação da sessão interativa'));
    }, 20000);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });

  return { child, state, closed };
}

async function waitForOutput(state, expected, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (!state.stdout.includes(expected)) {
    if (Date.now() > deadline) {
      throw new Error(`timeout à espera de "${expected}"; stdout=${JSON.stringify(state.stdout)}`);
    }
    await delay(20);
  }
}

test('uma nova sessão começa sempre com o histórico vazio', async () => {
  const sandbox = createSandbox();
  try {
    const firstRun = await runCliProcess({ cwd: sandbox, input: '2+3\n7*6\n10/4\nhistory\n' });
    assert.equal(firstRun.code, 0);
    assert.match(firstRun.stdout, /1: 2\+3 = 5/);
    assert.match(firstRun.stdout, /2: 7\*6 = 42/);
    assert.match(firstRun.stdout, /3: 10\/4 = 2\.5/);

    const secondRun = await runCliProcess({ cwd: sandbox, input: 'history\n' });
    assert.equal(secondRun.code, 0);
    assert.equal(secondRun.stdout.trim(), EMPTY_HISTORY_MESSAGE);
  } finally {
    removeSandbox(sandbox);
  }
});

test('encerrar com Ctrl+D (EOF) não deixa ficheiros de estado com o histórico', async () => {
  const sandbox = createSandbox();
  try {
    const run = await runCliProcess({ cwd: sandbox, input: '2+3\n7*6\n10/4\n' });
    assert.equal(run.code, 0);
    assert.deepEqual(listTree(sandbox), []);
  } finally {
    removeSandbox(sandbox);
  }
});

test('interromper com Ctrl+C não deixa vestígios e a execução seguinte começa vazia', async () => {
  const sandbox = createSandbox();
  try {
    const session = startInteractiveSession(sandbox);
    session.child.stdin.write('2+3\n');
    await waitForOutput(session.state, '5');

    session.child.kill('SIGINT');
    const exit = await session.closed;
    assert.ok(
      exit.code === 130 || exit.signal === 'SIGINT',
      `esperava terminação por SIGINT, obtive code=${exit.code} signal=${exit.signal}`
    );
    assert.deepEqual(listTree(sandbox), []);

    const restarted = await runCliProcess({ cwd: sandbox, input: 'history\n' });
    assert.equal(restarted.code, 0);
    assert.equal(restarted.stdout.trim(), EMPTY_HISTORY_MESSAGE);
  } finally {
    removeSandbox(sandbox);
  }
});

test('duas instâncias em simultâneo não partilham histórico', async () => {
  const sandbox = createSandbox();
  const first = startInteractiveSession(sandbox);
  const second = startInteractiveSession(sandbox);

  try {
    first.child.stdin.write('2+3\n7*6\nhistory\n');
    await waitForOutput(first.state, '2: 7*6 = 42');

    second.child.stdin.write('history\n');
    await waitForOutput(second.state, EMPTY_HISTORY_MESSAGE);

    assert.match(first.state.stdout, /1: 2\+3 = 5/);
    assert.equal(second.state.stdout.trim(), EMPTY_HISTORY_MESSAGE);

    first.child.stdin.end();
    second.child.stdin.end();
    await Promise.all([first.closed, second.closed]);
  } finally {
    first.child.kill('SIGKILL');
    second.child.kill('SIGKILL');
    removeSandbox(sandbox);
  }
});

test('o exit code reflecte o último comando processado', async () => {
  const sandbox = createSandbox();
  try {
    const success = await runCliProcess({ cwd: sandbox, input: '2+3\nhistory\n' });
    assert.equal(success.code, 0);

    const invalidArgument = await runCliProcess({ cwd: sandbox, input: '2+3\nhistory abc\n' });
    assert.notEqual(invalidArgument.code, 0);
    assert.ok(invalidArgument.stdout.includes(HISTORY_USAGE_MESSAGE));
    assert.match(invalidArgument.stdout, /1: 2\+3 = 5/s);

    const zeroArgument = await runCliProcess({ cwd: sandbox, input: 'history 0\n' });
    assert.notEqual(zeroArgument.code, 0);
    assert.ok(zeroArgument.stdout.includes(HISTORY_USAGE_MESSAGE));
  } finally {
    removeSandbox(sandbox);
  }
});
