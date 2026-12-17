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

- Dispara em `pull_request` para `main`, `qa` e `staging`, em `push` para as
  mesmas branches (`main` principal, `qa`, `staging`) e em `workflow_dispatch`
  (execução manual, útil para comprovar o CI enquanto não existe código).
- Corre em `ubuntu-latest` com PHP 8.1, 8.2 e 8.3 (matriz), Composer 2 (cache de
  pacotes do Composer gerido pela action `setup-php`) e as extensões `mbstring`,
  `curl` e `json`.
- Passos, por versão da matriz:
  1. **Verificar ambiente**: `php --version`, `composer --version` e presença das
     extensões `json` e `mbstring`.
  2. **Validar sintaxe PHP** (`php -l`) em todos os ficheiros `.php` fora de
     `vendor/`; se ainda não existirem ficheiros PHP, o passo emite um aviso e
     passa (o ambiente PHP é sempre verificado).
  3. **Sem `composer.json`**: o job valida o workflow e o ambiente PHP e assinala
     explicitamente que ainda não existem testes da aplicação.
  4. **Com `composer.json`**: `composer validate`, instalação de dependências
     (`composer install` com `composer.lock`, ou `composer update` com aviso
     quando não há lockfile) e execução da suite — script `test` do Composer, ou
     `vendor/bin/phpunit`, `vendor/bin/pest`, ou `phpunit` no `PATH`. Falhas de
     teste falham o job; não são ignoradas. Se existir configuração de testes
     (`phpunit.xml`, `phpunit.xml.dist` ou `pest.php`) mas nenhum runner
     disponível, o job falha em vez de passar silenciosamente. Se não existirem
     testes nem runner, o passo avisa e não afirma ter executado testes.
  5. **Lint/análise estática** corre apenas quando o `composer.json` define os
     scripts `lint`, `analyse`, `analyze`, `stan` ou `cs`.
  6. **Resumo**: publica no *job summary* o que foi efetivamente comprovado,
     incluindo se já existem testes da aplicação ou apenas validação do workflow
     e do ambiente PHP.
- Permissões mínimas (`contents: read`), credenciais não persistidas no checkout
  e `concurrency` por workflow+ref: execuções antigas são canceladas apenas em
  pull requests; em `push` para `main`, `qa` ou `staging` a execução vai sempre
  até ao fim, para que esses branches fiquem sempre com um resultado completo.
