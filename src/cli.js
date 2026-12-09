#!/usr/bin/env node
import { runConsole } from './console/runner.js';

const exitCode = await runConsole({ input: process.stdin, output: process.stdout });

process.exitCode = exitCode;
