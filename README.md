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

## Contrato da API (OpenAPI)

O contrato HTTP está definido em [`docs/openapi.yaml`](docs/openapi.yaml)
(OpenAPI 3.0.3) e é a fonte de verdade para a implementação e para os testes de
contrato das sub-tarefas seguintes. **Ainda não existe implementação**: o
ficheiro descreve apenas pedido, resposta de sucesso, respostas de erro e
exemplos.

### Endpoints

| Método | Caminho              | Descrição                                       |
| ------ | -------------------- | ----------------------------------------------- |
| `POST` | `/api/v1/calculate`  | Executa uma operação aritmética entre dois operandos. |
| `GET`  | `/health`            | Verificação de disponibilidade (liveness).      |

`POST` é usado porque o pedido transporta no corpo a operação a executar; o
cálculo não tem efeitos laterais, pelo que o endpoint é **determinístico e
idempotente** (o mesmo pedido válido devolve sempre a mesma resposta).

### Pedido

```json
{
  "operation": "addition",
  "operand1": 12.5,
  "operand2": 4.25
}
```

- `operation` (obrigatório): `addition` | `subtraction` | `multiplication` | `division`.
- `operand1`, `operand2` (obrigatórios): números JSON (`double`, IEEE-754). Não
  são aceites valores ausentes, `null`, strings, booleanos, objetos nem arrays.
- Campos desconhecidos são rejeitados.

### Resposta de sucesso (`200`)

```json
{ "result": 16.75 }
```

- `result` (obrigatório): número JSON com o resultado, sem arredondamento
  intermédio a inteiro. A precisão suportada é a da aritmética `double`
  (~15–17 dígitos decimais significativos); consumidores que comparem resultados
  devem usar tolerância (ex.: `abs(a - b) < 1e-9`).
- `subtraction` é `operand1 - operand2` (a ordem é significativa);
  `division` é `operand1 / operand2`.

### Respostas de erro (`4xx`/`5xx`)

Envelope único em todas as respostas de erro:

```json
{
  "code": "INVALID_OPERATION",
  "message": "Unsupported operation \"modulo\". Use one of addition, subtraction, multiplication, division.",
  "field": "operation"
}
```

- `code` (obrigatório): código estável legível por máquina — os consumidores
  devem ramificar por `code`, não por `message`.
- `message` (obrigatório): mensagem legível e segura, sem detalhes internos.
- `field` (opcional): campo do pedido responsável pelo erro (`operation`,
  `operand1`, `operand2`); ausente quando o erro não é atribuível a um campo.

| Situação                                                     | HTTP | `code`              | `field`                      |
| ------------------------------------------------------------ | ---- | ------------------- | ---------------------------- |
| JSON inválido, corpo mal formado ou campos desconhecidos    | 400  | `INVALID_REQUEST`   | campo ofensor, quando existe |
| Operação fora de `addition`/`subtraction`/`multiplication`/`division` | 400 | `INVALID_OPERATION` | `operation`         |
| Operando ausente, `null` ou não numérico                     | 400  | `INVALID_OPERAND`   | `operand1` ou `operand2`     |
| Divisor igual a zero em `division`                           | 422  | `DIVISION_BY_ZERO`  | `operand2`                   |
| Falha inesperada do servidor                                 | 500  | `INTERNAL_ERROR`    | (ausente)                    |

A divisão por zero é um pedido sintaticamente válido que viola uma regra de
domínio: devolve `4xx` (`422`, nunca `500`) com `code: DIVISION_BY_ZERO` e uma
`message` que identifica explicitamente a divisão por zero.

O contrato não exige autenticação nesta versão (`security: []`).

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
- Corre em `ubuntu-latest` com PHP 8.1, 8.2 e 8.3 (matriz), Composer 2, cache de
  pacotes Composer e as extensões `mbstring`, `curl` e `json`.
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
     disponível, o job falha em vez de passar silenciosamente.
  5. **Lint/análise estática** corre apenas quando o `composer.json` define os
     scripts `lint`, `analyse`, `stan` ou `cs`.
  6. **Resumo**: publica no *job summary* o que foi efetivamente comprovado,
     incluindo se já existem testes da aplicação ou apenas validação do workflow
     e do ambiente PHP.
- Permissões mínimas (`contents: read`), credenciais não persistidas no checkout
  e cancelamento de execuções antigas da mesma ref (`concurrency`).
