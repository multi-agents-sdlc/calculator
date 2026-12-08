#!/usr/bin/env node
/**
 * Verificação estática sem dependências externas.
 *
 * - `node scripts/typecheck.js`        → verifica sintaxe de todo o código JS;
 * - `node scripts/typecheck.js --lint` → além da sintaxe, valida as regras de
 *   redação do catálogo de mensagens (sem stack trace, sem jargão, com ação).
 *
 * Se `typescript` estiver instalado em `node_modules`, o `tsc --noEmit` corre
 * adicionalmente sobre o projeto (JSDoc + `jsconfig.json`).
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const directories = ["src", "test", "scripts"];
const lintMode = process.argv.includes("--lint");

/**
 * @param {string} directory
 * @returns {string[]}
 */
function collectJsFiles(directory) {
  const absolute = join(root, directory);

  if (!existsSync(absolute)) {
    return [];
  }

  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relative = join(directory, entry.name);

    return entry.isDirectory() ? collectJsFiles(relative) : entry.name.endsWith(".js") ? [relative] : [];
  });
}

let failures = 0;
const files = directories.flatMap(collectJsFiles);

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", join(root, file)], {
    encoding: "utf8",
  });

  if (result.status !== 0) {
    failures += 1;
    process.stderr.write(`✖ ${file}\n${result.stderr ?? ""}`);
  }
}

process.stdout.write(`Sintaxe verificada em ${files.length} ficheiro(s).\n`);

const tscPath = join(root, "node_modules", ".bin", "tsc");

if (existsSync(tscPath)) {
  const result = spawnSync(tscPath, ["--noEmit"], { cwd: root, encoding: "utf8", stdio: "inherit" });

  if (result.status !== 0) {
    failures += 1;
    process.stderr.write("✖ tsc --noEmit falhou.\n");
  }
} else {
  process.stdout.write("typescript não instalado: verificação de tipos via JSDoc ignorada.\n");
}

if (lintMode) {
  const { checkCatalog } = await import(join(root, "src", "catalog-guard.js"));
  const violations = checkCatalog();

  if (violations.length > 0) {
    failures += 1;
    process.stderr.write(`✖ Catálogo de mensagens inválido:\n${violations.map((v) => `  - ${v}`).join("\n")}\n`);
  } else {
    process.stdout.write("Catálogo de mensagens conforme as regras de redação.\n");
  }
}

process.exitCode = failures === 0 ? 0 : 1;
