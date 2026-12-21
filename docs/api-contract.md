# Contrato da API de calculadora (HTTP/JSON, PHP)

Contrato HTTP da API de calculadora com operações aritméticas básicas:
**adição**, **subtração**, **multiplicação** e **divisão**.

- Especificação legível por máquina (fonte de verdade dos schemas):
  [`docs/openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3).
- Este ficheiro é a versão narrativa do mesmo contrato: rotas, payloads,
  códigos de status, regras de validação, exemplos e racional das decisões.
- **Não inclui implementação.** O código PHP, o `composer.json` e a suite de
  testes são tarefas separadas. Quando existirem, devem cumprir este contrato
  (e o CI em `.github/workflows/ci.yml` valida-os).

## 1. Rotas

Todas as operações são `POST`, recebem JSON e devolvem JSON. O prefixo é
`/api/{operacao}`.

| Operação      | Método | Rota             | Corpo do pedido          | Resposta de sucesso (200) |
|---------------|--------|------------------|--------------------------|---------------------------|
| Adição        | `POST` | `/api/add`       | `{ "a": 2, "b": 3 }`     | `{ "result": 5 }`         |
| Subtração     | `POST` | `/api/subtract`  | `{ "a": 10, "b": 4 }`    | `{ "result": 6 }`         |
| Multiplicação | `POST` | `/api/multiply`  | `{ "a": 6, "b": 7 }`     | `{ "result": 42 }`        |
| Divisão       | `POST` | `/api/divide`    | `{ "a": 8, "b": 2 }`     | `{ "result": 4 }`         |

- As quatro operações são **binárias** (`a` e `b`), com semântica
  `a + b`, `a - b`, `a * b`, `a / b`. Em `/api/divide`, `a` é o dividendo e `b`
  o divisor.
- Os nomes das operações são exatamente `add`, `subtract`, `multiply` e
  `divide` (minúsculas, em inglês, alinhados com o vocabulário dos campos
  `a`/`b`/`result`). Não existem aliases nem versão no caminho.
- Qualquer outro caminho (`/api/power`, `/api/mod`, `/api/v1/calculate`, `/`),
  qualquer operação não suportada ou qualquer método diferente de `POST` nestas
  rotas devolve **HTTP 404** com `{ "error": "..." }`. O contrato **não** define
  `405 Method Not Allowed`.
- Um eventual endpoint de saúde (`GET /health`) está fora do âmbito deste
  contrato e não deve ser usado como prova das operações aritméticas.

## 2. Payload de entrada

`Content-Type: application/json`. O corpo é um objeto JSON com dois campos
obrigatórios:

```json
{ "a": 2, "b": 3 }
```

| Campo | Tipo JSON        | Obrigatório | Descrição |
|-------|------------------|-------------|-----------|
| `a`   | `number`         | sim         | Primeiro operando (dividendo em `/api/divide`). Inteiro ou decimal. |
| `b`   | `number`         | sim         | Segundo operando (divisor em `/api/divide`). Inteiro ou decimal. |

### Regras de validação de entrada

1. **Obrigatoriedade:** `a` e `b` têm de estar presentes no objeto JSON.
2. **Tipo:** cada operando tem de ser um **número JSON** (`int` ou `float` em
   PHP: `is_int()` ou `is_float()`), finito (`is_finite()`, ou seja `NAN`/`INF`
   não são aceites).
3. **Rejeitados com 422:**
   - campo ausente (`{ "a": 2 }`);
   - campo `null` (`{ "a": null, "b": 3 }`);
   - string, **incluindo strings numéricas** (`{ "a": "2", "b": 3 }` →
     inválido: o contrato não faz coerção de tipos);
   - booleano (`true`/`false`), array, objeto;
   - corpo em JSON válido que não é um objeto (ex.: `[2, 3]`, `"2"`, `5`).
4. **Campos desconhecidos** (ex.: `{ "a": 1, "b": 2, "op": "add" }`) são
   **ignorados** e não invalidam o pedido (extensão compatível).
5. O `Content-Type` do pedido não altera o parsing: o corpo é sempre
   interpretado como JSON. Um corpo vazio ou não-JSON é `400` (ver §4).
6. **Decimais** são suportados em todas as operações (ex.:
   `{ "a": 1.5, "b": 2.25 }` → `{ "result": 3.75 }` em `/api/add`).
7. **Divisão por zero:** em `/api/divide`, `b == 0` (incluindo `-0.0`) é
   `400`, não `422` — é a única regra de domínio do contrato e é verificada
   depois da validação de tipos.

### Ordem de validação (determinística)

A ordem abaixo é parte do contrato, para que pedidos com vários problemas
devolvam sempre o mesmo código:

1. Rota e método existem? → não: **404**
2. Corpo é JSON válido? → não: **400**
3. Corpo é um objeto JSON? → não: **422**
4. `a` presente? → não: **422** (`Campo 'a' é obrigatório.`)
5. `a` numérico? → não: **422** (`Campo 'a' deve ser um número (inteiro ou decimal).`)
6. `b` presente? → não: **422** (`Campo 'b' é obrigatório.`)
7. `b` numérico? → não: **422** (`Campo 'b' deve ser um número (inteiro ou decimal).`)
8. `b == 0` em `/api/divide`? → sim: **400** (divisão por zero)
9. Resultado não finito? → sim: **400** (`Resultado fora do intervalo numérico suportado.`)
10. Caso contrário: **200** com `{ "result": <number> }`.

## 3. Resposta de sucesso

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "result": 5 }
```

| Campo    | Tipo JSON | Descrição |
|----------|-----------|-----------|
| `result` | `number`  | Resultado da operação. Sempre número JSON, nunca string; nunca arredondado pela API. |

### Semântica numérica

- O cálculo é feito em **ponto flutuante** (PHP `float`, IEEE 754 double). O
  resultado pode ser devolvido como inteiro JSON (ex.: `{"result":4}` em
  `8 / 2`) ou decimal (ex.: `{"result":3.75}`), conforme o valor.
- Os consumidores **devem** aceitar tanto `4` como `4.0` e interpretar sempre
  como número JSON (não comparar texto).
- Seguem-se as regras IEEE 754: `0.1 + 0.2` produz
  `0.30000000000000004`. A API **não arredonda** nem garante número fixo de
  casas decimais; arredondamento e formatação são responsabilidade do cliente.
- Se o resultado não for representável como número JSON finito (overflow de
  double), a resposta é **400** com
  `{ "error": "Resultado fora do intervalo numérico suportado." }`, para nunca
  devolver `INF`/`NAN` (que não são JSON válido).

## 4. Resposta de erro

Formato único, para todos os erros, sem campos extra:

```json
{ "error": "Campo 'b' deve ser um número (inteiro ou decimal)." }
```

| Campo   | Tipo JSON | Descrição |
|---------|-----------|-----------|
| `error` | `string`  | Mensagem legível (UTF-8, português). Nunca contém stack traces, caminhos de ficheiros, credenciais ou detalhes internos. |

Os clientes devem decidir com base no **código de status HTTP**; o texto da
mensagem é informativo e pode ser reescrito sem quebra de contrato. As mensagens
canónicas por caso são:

| Situação | Status | Mensagem `error` |
|----------|--------|------------------|
| Corpo vazio ou JSON malformado | 400 | `Corpo do pedido inválido: JSON malformado.` |
| Divisão por zero (`b` = 0 em `/api/divide`) | 400 | `Divisão por zero: o campo 'b' não pode ser 0.` |
| Resultado não finito (overflow) | 400 | `Resultado fora do intervalo numérico suportado.` |
| Operação não suportada (ex.: `POST /api/mod`) | 404 | `Endpoint não encontrado: POST /api/mod.` |
| Rota inexistente ou método não suportado | 404 | `Endpoint não encontrado: GET /api/v1/calculate.` |
| `a` ausente | 422 | `Campo 'a' é obrigatório.` |
| `b` ausente | 422 | `Campo 'b' é obrigatório.` |
| `a` nulo ou não numérico | 422 | `Campo 'a' deve ser um número (inteiro ou decimal).` |
| `b` nulo ou não numérico | 422 | `Campo 'b' deve ser um número (inteiro ou decimal).` |
| JSON válido mas não é objeto | 422 | `O corpo do pedido deve ser um objeto JSON com os campos 'a' e 'b'.` |

Se ocorrer um erro interno não previsto, a resposta é **500** com
`{ "error": "Erro interno do servidor." }` — também em JSON, sem detalhes
internos. Este caso não faz parte do caminho felizes das operações e não é
esperado para pedidos válidos.

### Mapa de códigos de status

| Código | Quando |
|--------|--------|
| **200** | Operação calculada com sucesso. Corpo `{ "result": number }`. |
| **400** | Pedido malformado: JSON inválido/corpo vazio, divisão por zero ou resultado não finito. |
| **404** | Rota inexistente, operação não suportada ou método diferente de `POST`. |
| **422** | Payload sintaticamente válido mas com conteúdo inválido: operando ausente, nulo ou não numérico; corpo não objeto. |
| **500** | Falha interna não prevista (formato de erro mantido). |

**Sempre:** `Content-Type: application/json` e corpo JSON válido, em sucesso e em
erro, incluindo 404 e 500.

## 5. Exemplos

### 5.1 Sucesso

```bash
curl -i -X POST http://localhost:8080/api/add \
  -H 'Content-Type: application/json' \
  -d '{"a":2,"b":3}'
# HTTP/1.1 200 OK
# Content-Type: application/json
# {"result":5}

curl -s -X POST http://localhost:8080/api/subtract -d '{"a":10,"b":4}'   # {"result":6}
curl -s -X POST http://localhost:8080/api/multiply -d '{"a":6,"b":7}'    # {"result":42}
curl -s -X POST http://localhost:8080/api/divide   -d '{"a":8,"b":2}'    # {"result":4}
```

Decimais (ponto flutuante):

```bash
curl -s -X POST http://localhost:8080/api/add -d '{"a":1.5,"b":2.25}'
# {"result":3.75}
```

### 5.2 Operando ausente, nulo ou não numérico (`422`)

```bash
curl -i -X POST http://localhost:8080/api/add -d '{"a":2}'
# HTTP/1.1 422 Unprocessable Entity
# Content-Type: application/json
# {"error":"Campo 'b' é obrigatório."}

curl -i -X POST http://localhost:8080/api/add -d '{"a":2,"b":null}'
# HTTP/1.1 422 Unprocessable Entity
# {"error":"Campo 'b' deve ser um número (inteiro ou decimal)."}

curl -i -X POST http://localhost:8080/api/add -d '{"a":"dois","b":3}'
# HTTP/1.1 422 Unprocessable Entity
# {"error":"Campo 'a' deve ser um número (inteiro ou decimal)."}

curl -i -X POST http://localhost:8080/api/add -d '[2,3]'
# HTTP/1.1 422 Unprocessable Entity
# {"error":"O corpo do pedido deve ser um objeto JSON com os campos 'a' e 'b'."}
```

### 5.3 Divisão por zero (`400`)

```bash
curl -i -X POST http://localhost:8080/api/divide -d '{"a":8,"b":0}'
# HTTP/1.1 400 Bad Request
# Content-Type: application/json
# {"error":"Divisão por zero: o campo 'b' não pode ser 0."}
```

O servidor não propaga a exceção de divisão por zero do PHP (`DivisionByZeroError`
em PHP 8): a resposta é sempre JSON `400`, nunca um erro fatal nem `500` com HTML.

### 5.4 JSON malformado (`400`)

```bash
curl -i -X POST http://localhost:8080/api/add -d '{"a":2,"b":}'
# HTTP/1.1 400 Bad Request
# Content-Type: application/json
# {"error":"Corpo do pedido inválido: JSON malformado."}

curl -i -X POST http://localhost:8080/api/add -d ''
# HTTP/1.1 400 Bad Request
# {"error":"Corpo do pedido inválido: JSON malformado."}
```

### 5.5 Rota inexistente ou operação não suportada (`404`)

```bash
curl -i -X POST http://localhost:8080/api/mod -d '{"a":8,"b":3}'
# HTTP/1.1 404 Not Found
# Content-Type: application/json
# {"error":"Endpoint não encontrado: POST /api/mod."}

curl -i http://localhost:8080/api/unknown
# HTTP/1.1 404 Not Found
# Content-Type: application/json
# {"error":"Endpoint não encontrado: GET /api/unknown."}
```

## 6. Requisitos para a implementação (tarefas seguintes)

Orientações que derivam diretamente deste contrato e que a implementação PHP
deve respeitar (não implementadas nesta tarefa):

- **Fronteira HTTP fina:** o handler/controller valida o formato do pedido e
  traduz o resultado ou o erro de domínio para `{ "result": ... }` /
  `{ "error": ... }` com o status da tabela do §4; a aritmética e a regra de
  divisão por zero ficam num serviço de domínio sem dependências do framework.
- **Sem exceções não tratadas:** todo o fluxo (incluindo `DivisionByZeroError`,
  JSON malformado e rota desconhecida) termina numa resposta JSON com o
  `Content-Type: application/json`.
- **Nunca devolver HTML:** o handler de erros global também tem de responder em
  JSON (evitar páginas de erro HTML do PHP ou do servidor embutido).
- **Testes de integração:** um teste por operação (200), um por classe de erro
  (400 JSON malformado, 400 divisão por zero, 404 rota/operação, 422 por campo
  ausente/nulo/não numérico) e um para decimais, verificando status, header
  `Content-Type` e o shape exato do JSON.
- **Alinhamento de docs:** se o contrato mudar, atualizar `docs/openapi.yaml`,
  este ficheiro e o `README.md` na mesma alteração.

## 7. Execução local e validação da especificação

```bash
# Validar sintaxe YAML/OpenAPI (qualquer validador OpenAPI 3.0)
npx @redocly/cli lint docs/openapi.yaml

# Quando a aplicação existir (ver README.md)
composer install
php -S localhost:8080 -t public
```
