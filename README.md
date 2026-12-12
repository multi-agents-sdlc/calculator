# calculator

API HTTP de calculadora (adição, subtração, multiplicação e divisão) em **PHP**.

## Stack e versões

- Runtime: **PHP 8.1+** (a User Story de origem exige PHP 8.1 ou superior).
- Gestor de dependências: **Composer 2** (`composer.json` e `composer.lock`).
- Testes: `phpunit`/`pest` ou um script `test` declarado no `composer.json`.

> **Nota de histórico:** versões anteriores deste README e do workflow de CI
> descreviam uma stack Node.js. A User Story de origem identifica explicitamente
> PHP ("API de calculadora em PHP"), pelo que o CI foi reescrito para essa stack;
> o workflow Node.js era CI incompatível e foi substituído.

O repositório ainda não contém `composer.json`, código-fonte nem suite de testes da
aplicação. Quando forem adicionados, o CI passa automaticamente a validar o
manifest, instalar as dependências e executar os testes.

## Arranque local (quando a aplicação existir)

```bash
composer install
php -S localhost:8080 -t public   # expõe GET /health e POST /api/v1/calculate
```

O comando de arranque deve ser documentado no `composer.json` (ex.: script
`start`) ou num README específico da aplicação.

## CI

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

- Dispara em `pull_request` e `push` para `main`, `qa` e `staging`; inclui
  `workflow_dispatch` para reexecutar o pipeline manualmente.
- Corre em `ubuntu-latest` com PHP 8.1, 8.2 e 8.3 (matriz), Composer 2 e as
  extensões `mbstring`, `curl` e `json`.
- Passos, por versão da matriz:
  1. **Validar sintaxe PHP** (`php -l`) em todos os ficheiros `.php` fora de
     `vendor/` (raiz ou aninhado); se ainda não existirem ficheiros PHP, o passo
     emite um aviso e passa (o ambiente PHP é sempre verificado).
  2. **Sem `composer.json`**: o job valida o workflow e o ambiente PHP e assinala
     explicitamente que ainda não existem testes da aplicação.
  3. **Com `composer.json`**: `composer validate`, instalação de dependências
     (`composer install` com `composer.lock`, ou `composer update` com aviso
     quando não há lockfile) e execução da suite — script `test` do Composer, ou
     `vendor/bin/phpunit`/`vendor/bin/pest`. Falhas de teste falham o job; não são
     ignoradas.
  4. **Lint/análise estática** corre apenas quando o `composer.json` define os
     scripts `lint`, `analyse`, `stan` ou `cs`.
  5. **Resumo do CI** (sempre executado) publica no job summary a versão de PHP,
     os comandos de instalação e teste usados e a presença de
     `composer.json`/`composer.lock`.
- Permissões mínimas (`contents: read`), credenciais não persistidas no checkout
  e cancelamento de execuções antigas da mesma ref (`concurrency`).
