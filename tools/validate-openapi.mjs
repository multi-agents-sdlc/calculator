#!/usr/bin/env node
// Validação estrutural do contrato OpenAPI (docs/openapi.yaml).
//
// Sem dependências externas: o repositório ainda não tem package.json nem
// node_modules, e o CI precisa de verificar o próprio contrato. O script não
// substitui um validador OpenAPI completo — garante as propriedades que este
// contrato promete e que já falharam em revisão:
//
//   1. o ficheiro existe, é UTF-8/LF, sem tabs e termina em newline;
//   2. declara `openapi: 3.0.x` e tem info/paths/components;
//   3. todos os `$ref` internos resolvem para um componente definido;
//   4. `operationId` únicos e as rotas fixadas pelo contrato existem;
//   5. a tabela `x-error-codes` bate 1:1 com os enums de
//      `ErrorDetail.code` / `ErrorDetail.numericCode`;
//   6. `x-field-semantics` cobre exatamente os códigos de erro (partição);
//   7. nenhum código de erro é "morto": todos têm exemplo em
//      components/examples com o par code/numericCode correspondente.
//
// Uso: node tools/validate-openapi.mjs [caminho]   (default: docs/openapi.yaml)

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(process.argv[2] ?? 'docs/openapi.yaml');
const errors = [];
const checks = [];

const fail = (message) => errors.push(message);
const ok = (message) => checks.push(message);

const indentOf = (line) => line.match(/^ */)[0].length;
const isContent = (line) => line.trim() !== '' && !line.trim().startsWith('#');

let text;
try {
  text = readFileSync(file, 'utf8');
} catch (err) {
  console.error(`Não foi possível ler ${file}: ${err.message}`);
  process.exit(1);
}

if (text.trim() === '') {
  console.error(`O documento ${file} está vazio.`);
  process.exit(1);
}

if (text.includes('\r')) fail('O ficheiro contém CRLF; usar apenas LF.');
if (text.includes('\t')) fail('O ficheiro contém tabs; usar espaços.');
if (!text.endsWith('\n')) fail('O ficheiro não termina em newline.');
// O newline final deixa uma última entrada vazia em split(): remove-a para não
// confundir os cálculos de indentação.
const rawLines = text.split('\n');
const lines = rawLines[rawLines.length - 1] === '' ? rawLines.slice(0, -1) : rawLines;
if (!text.includes('\r') && !text.includes('\t') && text.endsWith('\n')) {
  ok(`ficheiro: ${lines.length} linhas, LF, sem tabs, newline final presente`);
}

// --------------------------------------------------------------------------
// Helpers de navegação por indentação (o YAML deste contrato usa 2 espaços)
// --------------------------------------------------------------------------
const findKeyLine = (name, indent) =>
  lines.findIndex((line) => isContent(line) && indentOf(line) === indent && line.trim().startsWith(`${name}:`));

const blockEnd = (startIdx, indent) => {
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (!isContent(lines[i])) continue;
    if (indentOf(lines[i]) <= indent) return i;
  }
  return lines.length;
};

/** Chaves de mapeamento (aceita `/`, `{}`, `.`, `-`, `_` nos nomes). */
const childKeys = (startIdx, endIdx, indent) => {
  const names = [];
  for (let i = startIdx + 1; i < endIdx; i += 1) {
    if (!isContent(lines[i])) continue;
    if (indentOf(lines[i]) !== indent) continue;
    const match = lines[i].trim().match(/^([^\s:][^:]*):/);
    if (match) names.push(match[1].trim().replace(/^['"]|['"]$/g, ''));
  }
  return names;
};

/** Itens (`- valor`) de uma chave-escalar dentro de [start, end). */
const enumValues = (startIdx, endIdx, key) => {
  const keyIdx = lines.findIndex(
    (line, i) => i >= startIdx && i < endIdx && isContent(line) && line.trim().startsWith(`${key}:`)
  );
  if (keyIdx === -1) return null;
  const keyIndent = indentOf(lines[keyIdx]);
  const values = [];
  for (let i = keyIdx + 1; i < endIdx; i += 1) {
    if (!isContent(lines[i])) continue;
    const lineIndent = indentOf(lines[i]);
    if (lineIndent < keyIndent) break;
    const match = lines[i].trim().match(/^-\s+(.+)$/);
    if (match) {
      values.push(match[1].trim().replace(/^['"]|['"]$/g, ''));
      continue;
    }
    if (lineIndent <= keyIndent) break;
  }
  return values;
};

// --------------------------------------------------------------------------
// 2. Estrutura de topo
// --------------------------------------------------------------------------
const versionLine = lines.find((line) => line.startsWith('openapi:'));
if (!versionLine) {
  fail('Falta a chave de topo `openapi:`.');
} else {
  const version = versionLine.split(':')[1].trim().replace(/^['"]|['"]$/g, '');
  if (!/^3\.0\.\d+$/.test(version)) {
    fail(`Versão OpenAPI inesperada: "${version}" (esperado 3.0.x — usar 3.0.3).`);
  } else {
    ok(`openapi: ${version}`);
  }
}

const missingTopLevel = ['info', 'paths', 'components'].filter((key) => findKeyLine(key, 0) === -1);
if (missingTopLevel.length > 0) {
  fail(`Faltam secções de topo: ${missingTopLevel.join(', ')}.`);
} else {
  ok('secções de topo info/paths/components presentes');
}

// --------------------------------------------------------------------------
// 3. $ref internos
// --------------------------------------------------------------------------
const SECTIONS = ['schemas', 'responses', 'parameters', 'headers', 'examples', 'requestBodies'];
const defined = new Map();
for (const section of SECTIONS) {
  const start = findKeyLine(section, 2);
  defined.set(section, start === -1 ? [] : childKeys(start, blockEnd(start, 2), 4));
}
const totalComponents = [...defined.values()].reduce((acc, names) => acc + names.length, 0);

const refs = new Set();
for (const line of lines) {
  const match = line.match(/\$ref:\s*['"]?#\/components\/([A-Za-z]+)\/([A-Za-z0-9_]+)['"]?/);
  if (match) refs.add(`${match[1]}/${match[2]}`);
}
const unresolved = [...refs].filter((ref) => {
  const [section, name] = ref.split('/');
  return !(defined.get(section) ?? []).includes(name);
});
if (unresolved.length > 0) {
  fail(`$ref não resolvem: ${unresolved.join(', ')}`);
} else {
  ok(`${refs.size} $ref internos resolvem (${totalComponents} componentes definidos)`);
}

// --------------------------------------------------------------------------
// 4. Rotas e operationId
// --------------------------------------------------------------------------
const pathsStart = findKeyLine('paths', 0);
const pathsEnd = pathsStart === -1 ? 0 : blockEnd(pathsStart, 0);
const pathNames = pathsStart === -1 ? [] : childKeys(pathsStart, pathsEnd, 2);

const requiredPaths = [
  '/api/v1/health',
  '/api/v1/openapi.json',
  '/api/v1/calc/add',
  '/api/v1/calc/sub',
  '/api/v1/calc/mul',
  '/api/v1/calc/div',
  '/api/v1/calc/{operation}',
];
for (const path of requiredPaths) {
  if (!pathNames.includes(path)) fail(`Rota obrigatória em falta no contrato: ${path}`);
}

for (const path of pathNames) {
  const idx = lines.findIndex((line) => indentOf(line) === 2 && line.trim().startsWith(`${path}:`));
  if (idx === -1) continue;
  const end = blockEnd(idx, 2);
  const methods = childKeys(idx, end, 4).filter((key) => ['get', 'post', 'put', 'patch', 'delete'].includes(key));
  if (methods.length === 0) {
    fail(`O path ${path} não declara nenhum método HTTP.`);
    continue;
  }
  for (const method of methods) {
    const mIdx = lines.findIndex(
      (line, i) => i > idx && i < end && indentOf(line) === 4 && line.trim().startsWith(`${method}:`)
    );
    if (mIdx === -1) continue;
    const mEnd = blockEnd(mIdx, 4);
    const sectionText = lines.slice(mIdx, mEnd).join('\n');
    if (!/^\s+responses:/m.test(sectionText)) fail(`${method.toUpperCase()} ${path} não declara responses.`);
    if (!/^\s+operationId:/m.test(sectionText)) fail(`${method.toUpperCase()} ${path} não declara operationId.`);
    if (!/'[1-5]\d\d':|\bdefault:/.test(sectionText)) {
      fail(`${method.toUpperCase()} ${path} não declara nenhum código de resposta.`);
    }
  }
}

const operationIds = [...text.matchAll(/operationId:\s*([A-Za-z0-9_]+)/g)].map((m) => m[1]);
const duplicateIds = operationIds.filter((id, i) => operationIds.indexOf(id) !== i);
if (duplicateIds.length > 0) {
  fail(`operationId duplicados: ${[...new Set(duplicateIds)].join(', ')}`);
} else if (pathNames.length > 0) {
  ok(`${pathNames.length} paths, ${operationIds.length} operações com operationId único`);
}

// --------------------------------------------------------------------------
// 5/6/7. Catálogo de erros, enums e exemplos
// --------------------------------------------------------------------------
const tableStart = findKeyLine('x-error-codes', 0);
const tableEnd = tableStart === -1 ? 0 : blockEnd(tableStart, 0);
const table = [];
for (let i = tableStart + 1; i < tableEnd; i += 1) {
  const codeMatch = lines[i].trim().match(/^-\s+code:\s*([A-Z_]+)$/);
  if (!codeMatch) continue;
  const entry = { code: codeMatch[1] };
  for (let j = i + 1; j < tableEnd; j += 1) {
    if (/^\s*-\s+code:/.test(lines[j])) break;
    const field = lines[j].trim().match(/^([A-Za-z]+):\s*(.+)$/);
    if (field) entry[field[1]] = field[2].trim().replace(/^['"]|['"]$/g, '');
  }
  table.push(entry);
}
if (table.length === 0) {
  fail('`x-error-codes` está ausente ou vazio.');
} else {
  ok(`x-error-codes: ${table.length} códigos estáveis`);
}

const codes = table.map((entry) => entry.code);
const numericCodes = table.map((entry) => String(entry.numericCode));
const dupCodes = codes.filter((code, i) => codes.indexOf(code) !== i);
const dupNumeric = numericCodes.filter((code, i) => numericCodes.indexOf(code) !== i);
if (dupCodes.length > 0) fail(`x-error-codes com \`code\` duplicado: ${[...new Set(dupCodes)].join(', ')}`);
if (dupNumeric.length > 0) fail(`x-error-codes com \`numericCode\` duplicado: ${[...new Set(dupNumeric)].join(', ')}`);

const errorDetailStart = findKeyLine('ErrorDetail', 4);
if (errorDetailStart === -1) {
  fail('Falta o schema `ErrorDetail` em components/schemas.');
} else {
  const errorDetailEnd = blockEnd(errorDetailStart, 4);
  const errorDetailText = lines.slice(errorDetailStart, errorDetailEnd).join('\n');
  const schemaCodes = enumValues(errorDetailStart, errorDetailEnd, 'code') ?? [];
  const schemaNumeric = enumValues(errorDetailStart, errorDetailEnd, 'numericCode') ?? [];
  const missingInSchema = codes.filter((code) => !schemaCodes.includes(code));
  const extraInSchema = schemaCodes.filter((code) => !codes.includes(code));
  const missingNumeric = numericCodes.filter((numeric) => !schemaNumeric.includes(numeric));
  const extraNumeric = schemaNumeric.filter((numeric) => !numericCodes.includes(numeric));
  if (missingInSchema.length > 0) fail(`Códigos em x-error-codes ausentes do enum ErrorDetail.code: ${missingInSchema.join(', ')}`);
  if (extraInSchema.length > 0) fail(`Códigos no enum ErrorDetail.code ausentes de x-error-codes: ${extraInSchema.join(', ')}`);
  if (missingNumeric.length > 0) fail(`numericCode em x-error-codes ausente do enum ErrorDetail.numericCode: ${missingNumeric.join(', ')}`);
  if (extraNumeric.length > 0) fail(`numericCode no enum ErrorDetail.numericCode ausente de x-error-codes: ${extraNumeric.join(', ')}`);
  if (
    missingInSchema.length + extraInSchema.length + missingNumeric.length + extraNumeric.length === 0
  ) {
    ok('enums ErrorDetail.code/numericCode alinhados 1:1 com x-error-codes');
  }
  if (!/field:\n\s+type:\s*string/.test(errorDetailText)) {
    fail('`ErrorDetail.field` não está declarado, ou não é do tipo string.');
  }
  const requiredMatch = errorDetailText.match(/^\s+required:\s*\[([^\]]*)\]/m);
  if (requiredMatch && /\bfield\b/.test(requiredMatch[1])) {
    fail('`field` não pode ser obrigatório: é omitido quando o erro não é atribuível a um campo do payload.');
  }
}

// Partição de x-field-semantics
const semanticsStart = findKeyLine('x-field-semantics', 0);
const semanticsEnd = semanticsStart === -1 ? 0 : blockEnd(semanticsStart, 0);
const fieldPresent = semanticsStart === -1 ? [] : enumValues(semanticsStart, semanticsEnd, 'fieldPresent') ?? [];
const fieldOmitted = semanticsStart === -1 ? [] : enumValues(semanticsStart, semanticsEnd, 'fieldOmitted') ?? [];

if (semanticsStart === -1) {
  fail('Falta `x-field-semantics` (regra normativa de presença de `error.field`).');
} else {
  const overlap = fieldPresent.filter((code) => fieldOmitted.includes(code));
  const uncovered = codes.filter((code) => !fieldPresent.includes(code) && !fieldOmitted.includes(code));
  const unknown = [...fieldPresent, ...fieldOmitted].filter((code) => !codes.includes(code));
  if (overlap.length > 0) fail(`x-field-semantics: códigos em ambas as listas: ${overlap.join(', ')}`);
  if (uncovered.length > 0) fail(`x-field-semantics: códigos sem regra de field: ${uncovered.join(', ')}`);
  if (unknown.length > 0) fail(`x-field-semantics: códigos inexistentes: ${unknown.join(', ')}`);
  if (overlap.length + uncovered.length + unknown.length === 0 && codes.length > 0) {
    ok('x-field-semantics particiona todos os códigos em fieldPresent/fieldOmitted');
  }
  // Coerência com a coluna fieldPresent de x-error-codes.
  for (const entry of table) {
    const declared = entry.fieldPresent === 'true';
    if (declared && !fieldPresent.includes(entry.code)) {
      fail(`x-error-codes: ${entry.code} declara fieldPresent=true mas x-field-semantics não o lista em fieldPresent.`);
    }
    if (!declared && !fieldOmitted.includes(entry.code)) {
      fail(`x-error-codes: ${entry.code} declara fieldPresent=false mas x-field-semantics não o lista em fieldOmitted.`);
    }
  }
}

// Nenhum código morto: cada código tem de aparecer num exemplo.
const examplesStart = findKeyLine('examples', 2);
if (examplesStart === -1) {
  fail('Falta a secção components/examples.');
} else {
  const examplesText = lines.slice(examplesStart, blockEnd(examplesStart, 2)).join('\n');
  const pairs = new Set(
    [...examplesText.matchAll(/code:\s*([A-Z_]+)\n\s+numericCode:\s*(\d+)/g)].map((m) => `${m[1]}/${m[2]}`)
  );
  const deadCodes = table.filter((entry) => !pairs.has(`${entry.code}/${entry.numericCode}`));
  if (deadCodes.length > 0) {
    fail(
      `Códigos sem exemplo documentado em components/examples: ${deadCodes
        .map((entry) => `${entry.code}/${entry.numericCode}`)
        .join(', ')}`
    );
  } else if (table.length > 0) {
    ok('todos os códigos de erro têm exemplo com code/numericCode coerentes');
  }

  // Exemplos de erro não podem usar `field`/`supportedOperators` fora da regra.
  for (const block of examplesText.split(/\n {4}[A-Za-z0-9_]+:/)) {
    const codeMatch = block.match(/code:\s*([A-Z_]+)/);
    if (!codeMatch) continue;
    const code = codeMatch[1];
    const hasField = /^\s+field:\s*\S/m.test(block);
    const hasSupported = /^\s+supportedOperators:/m.test(block);
    if (fieldOmitted.includes(code) && hasField) {
      fail(`Exemplo de ${code} inclui \`field\`, mas x-field-semantics omite-o nesse código.`);
    }
    if (fieldPresent.includes(code) && !hasField) {
      fail(`Exemplo de ${code} não inclui \`field\`, obrigatório nesse código.`);
    }
    if (code === 'UNKNOWN_OPERATOR' && !hasSupported) {
      fail('Exemplo de UNKNOWN_OPERATOR sem `supportedOperators`.');
    }
    if (code !== 'UNKNOWN_OPERATOR' && hasSupported) {
      fail(`Exemplo de ${code} inclui \`supportedOperators\`, reservado a UNKNOWN_OPERATOR.`);
    }
  }
}

// Cabeçalho Content-Type fixado no contrato
if (!/enum:\n\s+- application\/json; charset=utf-8/.test(text)) {
  fail('O cabeçalho ContentType não fixa `application/json; charset=utf-8`.');
}

// --------------------------------------------------------------------------
// Relatório
// --------------------------------------------------------------------------
for (const message of checks) console.log(`  ok  ${message}`);
if (errors.length > 0) {
  console.error(`\n${errors.length} problema(s) no contrato ${file}:`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`\nContrato válido: ${file}`);
