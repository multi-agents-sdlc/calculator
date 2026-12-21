# calculator

API HTTP de calculadora (adição, subtração, multiplicação e divisão) em **PHP**.

## Stack e versões

- Runtime: **PHP 8.1+** (a User Story de origem exige PHP 8.1 ou superior).
- Gestor de dependências: **Composer 2** (`composer.json`).
- Testes: **PHPUnit 10** (`composer test`).
- Sem framework: roteamento HTTP mínimo próprio (`src/Http/Router.php`).

> **Nota de histórico:** versões anteriores deste README e do workflow de CI
> descreviam uma stack Node.js. A User Story de origem identifica explicitamente
> PHP ("API de calculadora em PHP"), pelo que o CI foi reescrito para essa stack;
> o workflow Node.js era CI incompatível e foi substituído.

## Arranque local

```bash
composer install
composer start          # php -S localhost:8080 -t public public/index.php
```

`public/index.php` é o *front controller* e serve também de *router script* ao
servidor embutido do PHP, pelo que qualquer caminho (incluindo inexistentes) é
encaminhado para a aplicação.

Verificação rápida:

```bash
curl -i http://localhost:8080/api/health
# HTTP/1.1 200 OK
# Content-Type: application/json
# {"status":"ok"}
```

## Testes

```bash
composer test           # vendor/bin/phpunit (configuração em phpunit.xml.dist)
```

## Contrato

O contrato de referência é [`openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3).

Endpoints previstos no contrato:

| Método | Caminho          | Sucesso                        |
| ------ | ---------------- | ------------------------------ |
| GET    | `/api/health`    | `200 {"status": "ok"}`         |
| POST   | `/api/add`       | `200 {"result": <number>}`     |
| POST   | `/api/subtract`  | `200 {"result": <number>}`     |
| POST   | `/api/multiply`  | `200 {"result": <number>}`     |
| POST   | `/api/divide`    | `200 {"result": <number>}`     |

Envelope de erro (todas as respostas de erro, sempre com
`Content-Type: application/json`):

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Campo obrigatório em falta: b." } }
```

| HTTP | `code`                 | Quando                                                                    |
| ---- | ---------------------- | ------------------------------------------------------------------------- |
| 400  | `INVALID_PAYLOAD`      | Corpo ausente, JSON inválido ou `Content-Type` ≠ `application/json`.      |
| 400  | `VALIDATION_ERROR`     | `a`/`b` em falta, `null` ou não numéricos (a `message` indica o campo).    |
| 400  | `DIVISION_BY_ZERO`     | `POST /api/divide` com `b` igual a `0` (sem campo `result`).              |
| 404  | `NOT_FOUND`            | Rota não registada (ex.: `POST /api/pow`).                                 |
| 405  | `METHOD_NOT_ALLOWED`   | Rota existente com método não suportado (inclui header `Allow`).           |
| 500  | `INTERNAL_ERROR`       | Falha inesperada do servidor, sem detalhes internos.                       |

Sem autenticação e sem rate limiting nesta iteração.

### Precisão numérica

O resultado é sempre um **número JSON** e o cálculo usa o tipo `float` do PHP
(IEEE-754, 64 bits), sem arredondamento adicional. Decisão e consequências em
[`docs/decisions/0001-json-number-float-precision.md`](docs/decisions/0001-json-number-float-precision.md).

## Estrutura

```
openapi.yaml                       contrato OpenAPI 3.0.3
public/index.php                   front controller / router script
src/
  Kernel.php                       composição de rotas e mapeamento de erros
  Controller/HealthController.php  GET /api/health
  Http/Request.php                 pedido independente do SAPI
  Http/Response.php                resposta sempre JSON (sucesso e erro)
  Http/Router.php                  roteamento método + caminho
  Http/ErrorCode.php               códigos de erro do contrato
  Http/ApiException.php            erro esperado → envelope JSON
tests/Unit/                        testes PHPUnit (Request, Response, Router, Kernel)
docs/decisions/                    registos de decisão (ADRs)
```

### Estado atual

- **Implementado:** esqueleto do projeto (Composer, autoload PSR-4 `App\` →
  `src/`), roteamento HTTP, `GET /api/health`, envelope de erro padronizado
  (404/405/500) e o contrato OpenAPI completo.
- **Ainda não implementado:** os handlers de `POST /api/add`, `POST /api/subtract`,
  `POST /api/multiply` e `POST /api/divide`. Estão descritos no contrato e são
  registados nas subtasks seguintes; até lá respondem `404 NOT_FOUND` como
  qualquer rota não registada.

### Camadas

- `public/index.php` e `src/Http/*` — transporte (converter pedido HTTP em
  objeto e objeto em resposta JSON; nunca expõem stack traces).
- `src/Controller/*` — handlers finos: validam o formato do pedido e delegam.
- Os casos de uso de cálculo e a validação de operandos entram nas subtasks
  seguintes, sem conhecer o framework.

## Configuração e segredos

O projeto não precisa de configuração nem de credenciais para arrancar: não
existem ficheiros `.env` versionados nem valores sensíveis no repositório
(ver `.gitignore`). Se no futuro forem necessários (ex.: porta, CORS), devem ser
lidos de variáveis de ambiente e documentados em `.env.example` sem valores
reais.

## CI

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

- Dispara em `pull_request` para `main`, `qa` e `staging`, em `push` para as
  mesmas branches (`main` principal, `qa`, `staging`) e em `workflow_dispatch`.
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
     `{"result":3.75,"ok":true}`.
  3. **Validar sintaxe PHP** (`php -l`) em todos os ficheiros `.php` fora de
     `vendor/`.
  4. **Validar o manifest**: `composer validate --no-interaction --no-check-publish`.
  5. **Instalar dependências**: `composer install` com `composer.lock`, ou
     `composer update` com aviso quando não há lockfile.
  6. **Executar testes**: corre o script `test` do Composer (`phpunit`), ou
     `vendor/bin/phpunit`/`vendor/bin/pest` como alternativa. Falhas de teste
     falham o job.
  7. **Lint/análise estática**: corre apenas quando o `composer.json` define os
     scripts `lint`, `analyse`, `analyze`, `stan` ou `cs` (não definidos nesta
     iteração).
  8. **Resumo**: publica no *job summary* o que foi efetivamente comprovado.
- Permissões mínimas (`contents: read`), credenciais não persistidas no checkout
  e `concurrency` por workflow+ref: execuções antigas são canceladas apenas em
  pull requests; em `push` para `main`, `qa` ou `staging` a execução vai sempre
  até ao fim.

### Estado atual da verificação

- O repositório tem `composer.json`, código-fonte PHP e uma suite PHPUnit
  (`composer test`), executada pelo CI em PHP 8.1, 8.2 e 8.3.
- Não existe `composer.lock` versionado: o CI instala com `composer update`
  (com aviso) até que o lockfile seja gerado e commitado num ambiente com
  Composer.
