# calculator

API HTTP de calculadora (adição, subtração, multiplicação e divisão) em Node.js.

## Stack e versões

- Runtime: **Node.js** (LTS 20 ou 22)
- Gestor de pacotes: **npm** (lockfile `package-lock.json`); `pnpm` e `yarn` também são
  detetados pelo CI caso esses lockfiles existam.

O repositório ainda não contém `package.json`, código-fonte nem suite de testes da
aplicação. Quando forem adicionados, o CI passa automaticamente a instalar as
dependências e a executar os scripts `test`, `lint` e `typecheck` definidos no manifest.

## Arranque local (quando a aplicação existir)

```bash
npm install
npm start   # arranca o serviço e expõe GET /health
```

O comando de arranque deve ser declarado no script `start` do `package.json`.

## CI

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

- Dispara em `pull_request` e `push` para `main`, `qa` e `staging`.
- Corre em `ubuntu-latest` com Node.js 20 e 22 (matriz).
- Sem `package.json`: valida apenas o workflow e o ambiente Node.js e assinala
  explicitamente que ainda não existem testes da aplicação.
- Com `package.json`: instala dependências com o gestor correspondente ao lockfile
  (`npm ci` / `pnpm install --frozen-lockfile` / `yarn install --frozen-lockfile`,
  ou `npm install` se não houver lockfile) e executa `npm test`. Falhas de teste
  falham o job; não são ignoradas.
- Permissões mínimas (`contents: read`) e credenciais não persistidas no checkout.
