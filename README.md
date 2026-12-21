# calculator

API HTTP de calculadora (adição, subtração, multiplicação e divisão) em **PHP**.

## Contrato da API

O contrato HTTP está definido em:

- [`docs/openapi.yaml`](docs/openapi.yaml) — especificação OpenAPI 3.0.3 (fonte de
  verdade de rotas, schemas e respostas).
- [`docs/api-contract.md`](docs/api-contract.md) — contrato narrativo: regras de
  validação, ordem de validação, mensagens de erro canónicas e exemplos `curl`.

Resumo das rotas (todas `POST`, `Content-Type: application/json`):

| Operação      | Rota            | Pedido               | Sucesso (200)     |
|---------------|-----------------|----------------------|-------------------|
| Adição        | `POST /api/add`      | `{ "a": 2, "b": 3 }`  | `{ "result": 5 }`  |
| Subtração     | `POST /api/subtract` | `{ "a": 10, "b": 4 }` | `{ "result": 6 }`  |
| Multiplicação | `POST /api/multiply` | `{ "a": 6, "b": 7 }`  | `{ "result": 42 }` |
| Divisão       | `POST /api/divide`   | `{ "a": 8, "b": 2 }`  | `{ "result": 4 }`  |

Erros usam sempre `{ "error": "<mensagem>" }`, com `Content-Type: application/json`:

| Código | Quando |
|--------|--------|
| 200 | Operação calculada com sucesso. |
| 400 | JSON malformado/corpo vazio, divisão por zero (`b` = 0) ou resultado não finito. |
| 404 | Rota inexistente, operação não suportada ou método diferente de `POST`. |
| 422 | Operando ausente, nulo ou não numérico; corpo em JSON válido que não é objeto. |

O contrato **não** define implementação: o código PHP, o `composer.json` e a
suite de testes são tarefas seguintes.

## Stack e versões

- Runtime: **PHP 8.1+** (a User Story de origem exige PHP 8.1 ou superior).
- Gestor de dependências: **Composer 2** (`composer.json` e `composer.lock`).
- Testes: `phpunit`/`pest` ou um script `test` declarado no `composer.json`.

> **Nota de histórico:** versões anteriores deste README e do workflow de CI
> descreviam uma stack Node.js. A User Story de origem identifica explicitamente
> PHP ("API de calculadora em PHP"), pelo que o CI foi reescrito para essa stack;
> o workflow Node.js era CI incompatível e foi substituído.

O repositório contém apenas a documentação do contrato (`docs/`), o README e o
CI: ainda não existem `composer.json`, código-fonte nem suite de testes da
aplicação. Quando forem adicionados, o CI passa automaticamente a validar o
manifest, instalar as dependências e executar os testes.

## Arranque local (quando a aplicação existir)

```bash
composer install
php -S localhost:8080 -t public
```

A aplicação deve expor as rotas definidas em [`docs/openapi.yaml`](docs/openapi.yaml)
(`POST /api/add`, `POST /api/subtract`, `POST /api/multiply`, `POST /api/divide`).
Qualquer outra rota — incluindo um eventual `GET /health`, que fica fora do
âmbito do contrato — não faz parte deste contrato.

O comando de arranque deve ser documentado no `composer.json` (ex.: script
`start`) ou num README específico da aplicação.

## CI

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

- Dispara em `pull_request` para `main`, `qa` e `staging`, em `push` para as
  mesmas branches (`main` principal, `qa`, `staging`) e em `workflow_dispatch`
  (execução manual, útil para comprovar o CI enquanto não existe código).
- Corre em `ubuntu-latest` com PHP 8.1, 8.2 e 8.3 (matriz), Composer 2 e as
  extensões `mbstring`, `curl` e `json`. Não existe cache de pacotes do Composer
  no workflow (sem `composer.lock` não há chave estável para indexar a cache);
  quando o lockfile passar a existir, pode ser adicionado `cache: composer` ao
  passo `shivammathur/setup-php`.
- Passos, por versão da matriz:
  1. **Verificar ambiente**: `php --version`, `composer --version` e presença das
     extensões `json` e `mbstring`.
  2. **Validar execução PHP** (*smoke test* do runtime): garante `PHP >= 8.1`,
     executa um cálculo com decimais e verifica que `json_encode` produz exatamente
     `{"result":3.75,"ok":true}`. É a validação funcional mínima do ambiente da
     stack (serialização decimal determinística, base do contrato JSON da API) e
     **não** são testes da aplicação.
  3. **Validar sintaxe PHP** (`php -l`) em todos os ficheiros `.php` fora de
     `vendor/`; se ainda não existirem ficheiros PHP, o passo emite um aviso e
     passa (o ambiente PHP é sempre verificado).
  4. **Sem `composer.json`**: o job valida o workflow e o ambiente PHP e assinala
     explicitamente que ainda não existem testes da aplicação.
  5. **Com `composer.json`**: `composer validate`, instalação de dependências
     (`composer install` com `composer.lock`, ou `composer update` com aviso
     quando não há lockfile) e execução da suite — script `test` do Composer, ou
     `vendor/bin/phpunit`, `vendor/bin/pest`, ou `phpunit` no `PATH`. Falhas de
     teste falham o job; não são ignoradas. Se existir configuração de testes
     (`phpunit.xml`, `phpunit.xml.dist` ou `pest.php`) mas nenhum runner
     disponível, o job falha em vez de passar silenciosamente. Se não existirem
     testes nem runner, o passo avisa e não afirma ter executado testes.
  6. **Lint/análise estática** corre apenas quando o `composer.json` define os
     scripts `lint`, `analyse`, `analyze`, `stan` ou `cs`.
  7. **Resumo**: publica no *job summary* o que foi efetivamente comprovado,
     incluindo se já existem testes da aplicação ou apenas validação do workflow
     e do ambiente PHP.
- Permissões mínimas (`contents: read`), credenciais não persistidas no checkout
  e `concurrency` por workflow+ref: execuções antigas são canceladas apenas em
  pull requests; em `push` para `main`, `qa` ou `staging` a execução vai sempre
  até ao fim, para que esses branches fiquem sempre com um resultado completo.

### Estado atual da verificação

- O repositório tem o contrato da API documentado (`docs/openapi.yaml` e
  `docs/api-contract.md`), mas ainda não tem `composer.json`, código-fonte PHP
  nem testes da aplicação.
- O CI comprova hoje: triggers e sintaxe do workflow, disponibilidade de PHP
  8.1/8.2/8.3 + Composer 2, extensões obrigatórias e execução real de código PHP
  com serialização JSON determinística.
- O CI **não** executa (porque não existem) testes da aplicação; tal não é
  afirmado em nenhum passo nem no *job summary*.
