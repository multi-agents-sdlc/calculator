# Contrato da API de Calculadora

| Campo | Valor |
| --- | --- |
| Versão do contrato | **1.0.0** |
| Versão da API | **v1** (`/api/v1`) |
| Estado | Publicado e congelado para implementação |
| Âmbito | Especificação HTTP (rotas, pedidos, respostas, erros, política numérica). **Não** define nem implementa a lógica de cálculo. |
| Idioma | Documento e mensagens de erro em português (pt-PT). Identificadores, rotas e códigos de erro em inglês. |
| Especificação alternativa equivalente | [`calculator.openapi.yaml`](./calculator.openapi.yaml) (OpenAPI 3.0.3) |

Este documento é a fonte de verdade do contrato. As tarefas de implementação, de
testes e de documentação **devem** consumi-lo tal como está definido aqui; qualquer
alteração ao contrato passa por uma nova versão deste documento (secção
[13](#13-versionamento-e-evolução-do-contrato)).

---

## 1. Convenções gerais

- **Base**: a aplicação é servida na raiz do host (ex.: `http://localhost:8080`).
  Todas as rotas funcionais são prefixadas por `/api/v1`.
- **Formato**: pedidos e respostas usam JSON (RFC 8259), codificado em UTF-8.
- **Respostas**: todos os corpos de resposta, de sucesso e de erro, são objetos
  JSON. Cabeçalho obrigatório em todas as respostas:
  `Content-Type: application/json; charset=utf-8`.
- **Pedidos com corpo**: o cabeçalho `Content-Type` é obrigatório e o seu tipo de
  media deve ser `application/json` (parâmetros adicionais, como `charset=utf-8`,
  são aceites e ignorados). Qualquer outro valor, ou a ausência do cabeçalho,
  produz `400 INVALID_REQUEST_BODY`.
- **Operandos**: lidos **apenas** do corpo JSON. Parâmetros de query string são
  ignorados (não são erro, mas também não são lidos); ver
  [secção 12](#12-decisões-assumidas-pressupostos-em-aberto).
- **Campos desconhecidos**: o corpo do pedido é validado de forma *fail-closed*:
  qualquer campo não previsto na secção [3](#3-formato-do-pedido) produz
  `400 INVALID_REQUEST_BODY`, com o nome do campo em `error.field`.
- **Autenticação/autorização**: inexistente nesta versão (serviço interno).
  Nenhum cabeçalho de autenticação é exigido nem interpretado.
- **Cabeçalho `Accept`**: ignorado; as respostas são sempre `application/json`.
- **CORS**: fora do âmbito da v1.
- **Tamanho máximo do corpo**: 8192 bytes. Corpos maiores produzem
  `400 INVALID_REQUEST_BODY`.
- **Um erro por resposta**: cada resposta de erro descreve **exatamente um**
  problema, escolhido pela ordem de precedência da secção
  [8](#8-precedência-de-validação).
- **Sem estado**: a API não guarda sessão, cookies, histórico nem qualquer estado
  partilhado entre pedidos.

---

## 2. Operações e rotas

Existe **uma única rota de cálculo**, `POST /api/v1/calculate`, e a operação é
selecionada pelo campo `operation` do corpo do pedido. Este padrão garante que as
quatro operações partilham o mesmo método, a mesma rota, o mesmo formato de
pedido, o mesmo formato de resposta e o mesmo formato de erro.

| Operação | `operation` | Método HTTP | Rota | Resultado esperado |
| --- | --- | --- | --- | --- |
| Adição | `add` | `POST` | `/api/v1/calculate` | `a + b` |
| Subtração | `subtract` | `POST` | `/api/v1/calculate` | `a - b` (primeiro menos segundo) |
| Multiplicação | `multiply` | `POST` | `/api/v1/calculate` | `a × b` |
| Divisão | `divide` | `POST` | `/api/v1/calculate` | `a ÷ b` (primeiro a dividir pelo segundo) |
| Estado do serviço | — | `GET` | `/health` | `{"status":"ok"}` |

Regras da tabela:

- Os valores de `operation` são **exatamente** os literais em minúsculas
  indicados acima (sensível a maiúsculas/minúsculas). Qualquer outro valor
  (`addition`, `ADD`, `modulo`, `""`, `null`, `1`, …) produz
  `422 VALIDATION_ERROR` com `error.field = "operation"`.
- Os caminhos são **exatamente** os indicados. Caminhos diferentes — incluindo
  variantes com barra final (`/api/v1/calculate/`), maiúsculas ou prefixos
  adicionais — produzem `404 NOT_FOUND`.
- `POST /api/v1/calculate` é a única rota que aceita corpo. `GET /health` é uma
  rota operacional: não aceita corpo e não usa o prefixo `/api/v1`.
- As operações são funções puras de `(operation, a, b)`: repetir exatamente o mesmo
  pedido produz exatamente a mesma resposta, sem efeitos colaterais e sem estado
  partilhado entre pedidos (idempotência de facto, mesmo sendo `POST`, porque o
  endpoint não cria nem altera recursos).

### 2.1 Adição — `add`

- **Método e rota**: `POST /api/v1/calculate`
- **Pedido**: `{"operation":"add","a":<número>,"b":<número>}`
- **Sucesso**: `200` com `{"result": <a + b>}`
- **Erros possíveis**: `400 INVALID_REQUEST_BODY`, `422 VALIDATION_ERROR`,
  `422 RESULT_OUT_OF_RANGE`, `405 METHOD_NOT_ALLOWED`, `500 INTERNAL_ERROR`

```http
POST /api/v1/calculate HTTP/1.1
Content-Type: application/json

{"operation":"add","a":1.5,"b":2.25}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"result":3.75}
```

### 2.2 Subtração — `subtract`

- **Método e rota**: `POST /api/v1/calculate`
- **Pedido**: `{"operation":"subtract","a":<número>,"b":<número>}`
- **Sucesso**: `200` com `{"result": <a - b>}` — **`a` é o primeiro operando
  (minuendo) e `b` o segundo (subtraendo)**. O nome dos campos é fixo: a ordem da
  operação é determinada pelo significado de `a` e `b`, nunca pela ordem em que
  aparecem no JSON.
- **Erros possíveis**: `400 INVALID_REQUEST_BODY`, `422 VALIDATION_ERROR`,
  `422 RESULT_OUT_OF_RANGE`, `405 METHOD_NOT_ALLOWED`, `500 INTERNAL_ERROR`

```http
POST /api/v1/calculate HTTP/1.1
Content-Type: application/json

{"operation":"subtract","a":5,"b":8}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"result":-3}
```

### 2.3 Multiplicação — `multiply`

- **Método e rota**: `POST /api/v1/calculate`
- **Pedido**: `{"operation":"multiply","a":<número>,"b":<número>}`
- **Sucesso**: `200` com `{"result": <a × b>}`
- **Erros possíveis**: `400 INVALID_REQUEST_BODY`, `422 VALIDATION_ERROR`,
  `422 RESULT_OUT_OF_RANGE`, `405 METHOD_NOT_ALLOWED`, `500 INTERNAL_ERROR`

```http
POST /api/v1/calculate HTTP/1.1
Content-Type: application/json

{"operation":"multiply","a":0.1,"b":0.2}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"result":0.02}
```

> `0.02`, e **não** `0.020000000000000004`: o contrato exige aritmética decimal
> exata, não aritmética binária de vírgula flutuante (secção
> [7](#7-tratamento-numérico-política-de-precisão-e-arredondamento)).

### 2.4 Divisão — `divide`

- **Método e rota**: `POST /api/v1/calculate`
- **Pedido**: `{"operation":"divide","a":<número>,"b":<número>}`
- **Sucesso**: `200` com `{"result": <a ÷ b>}` — `a` é o dividendo, `b` o divisor.
- **Divisor zero**: se `b` for igual a zero (`0`, `-0`, `0.0`, `0.000000`), a
  resposta é **`422` com `error.code = "DIVISION_BY_ZERO"`** e `error.field = "b"`.
  Nunca é devolvido `200`, nunca é devolvido `500`, e nunca é devolvido qualquer
  valor de resultado (parcial ou não). O mesmo se aplica a `0 ÷ 0`.
- **Erros possíveis**: `400 INVALID_REQUEST_BODY`, `422 VALIDATION_ERROR`,
  `422 DIVISION_BY_ZERO`, `422 RESULT_OUT_OF_RANGE`, `405 METHOD_NOT_ALLOWED`,
  `500 INTERNAL_ERROR`

```http
POST /api/v1/calculate HTTP/1.1
Content-Type: application/json

{"operation":"divide","a":10,"b":4}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"result":2.5}
```

```http
POST /api/v1/calculate HTTP/1.1
Content-Type: application/json

{"operation":"divide","a":10,"b":0}
```

```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json; charset=utf-8

{"error":{"code":"DIVISION_BY_ZERO","message":"O campo 'b' (divisor) não pode ser zero.","field":"b"}}
```

---

## 3. Formato do pedido

Aplica-se a `POST /api/v1/calculate`.

```json
{"operation":"add","a":1.5,"b":2.25}
```

O corpo **tem de** ser um objeto JSON com exatamente os três campos abaixo. Não são
aceites campos adicionais, valores `null`, campos em falta, nem qualquer outro
tipo de corpo (array, número, string, booleano, corpo vazio).

| Campo | Tipo | Obrigatório | Descrição e regras |
| --- | --- | --- | --- |
| `operation` | string | Sim | Um de `add`, `subtract`, `multiply`, `divide` (minúsculas, exato). |
| `a` | número JSON | Sim | Primeiro operando: aditivo/parcela, minuendo, fator ou dividendo, conforme a operação. |
| `b` | número JSON | Sim | Segundo operando: aditivo/parcela, subtraendo, fator ou **divisor**. |

Regras de tipo do operando (`a` e `b`):

- Tem de ser um **número JSON** (inteiro ou decimal, sem aspas), segundo a
  gramática `-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?`.
- **Não** são aceites: strings (`"1"`, `"1.5"`), booleanos (`true`/`false`),
  `null`, arrays, objetos, nem valores em falta.
- **Não** são aceites separadores de milhares, vírgula decimal (`1,5`), sinal `+`
  inicial (`+1`), zeros à esquerda (`01`), ponto sem dígitos (`1.`, `.5`),
  `NaN`/`Infinity`. As formas que não são números JSON válidos são rejeitadas como
  JSON malformado (`400 INVALID_REQUEST_BODY`); as que são números JSON mas não
  representam um decimal finito (ex.: `1e400`) são rejeitadas com
  `422 VALIDATION_ERROR`.
- Têm de respeitar o domínio numérico da secção
  [7](#7-tratamento-numérico-política-de-precisão-e-arredondamento):
  valor absoluto menor ou igual a `999999999.999999` e no máximo 6 casas decimais
  significativas.

Respostas para pedidos inválidos (exemplos não exaustivos):

| Pedido | Resposta |
| --- | --- |
| `{"operation":"add","a":1}` | `422` `VALIDATION_ERROR`, `field: "b"` |
| `{"operation":"add","a":null,"b":2}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{"operation":"add","a":"1","b":2}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{"operation":"add","a":true,"b":2}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{"a":1,"b":2}` | `422` `VALIDATION_ERROR`, `field: "operation"` |
| `{"operation":"modulo","a":1,"b":2}` | `422` `VALIDATION_ERROR`, `field: "operation"` |
| `{"operation":"add","a":1,"b":2,"c":3}` | `400` `INVALID_REQUEST_BODY`, `field: "c"` |
| `{"operation":"add","a":1000000000,"b":1}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{"operation":"add","a":1.0000001,"b":1}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{"operation":"add","a":1e400,"b":1}` | `422` `VALIDATION_ERROR`, `field: "a"` |
| `{` (JSON inválido) | `400` `INVALID_REQUEST_BODY` (sem `field`) |
| corpo vazio / sem corpo | `400` `INVALID_REQUEST_BODY` (sem `field`) |

---

## 4. Formato único de resposta de sucesso

Todas as operações bem-sucedidas devolvem **`200`** e o mesmo objeto JSON, com um
único campo:

```json
{"result":3.75}
```

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `result` | número JSON | Sim | Resultado da operação, como número JSON (nunca string), no domínio e no formato da secção [7](#7-tratamento-numérico-política-de-precisão-e-arredondamento). |

Regras de serialização do resultado:

- Número JSON, **sem aspas**; nunca `{"result":"3.75"}`.
- Ponto decimal (`.`), sem separadores de milhares, sem notação científica
  (`0.000002`, nunca `2.0E-6`).
- Sem zeros decimais finais desnecessários (`3`, nunca `3.0` ou `3.000000`;
  `2.5`, nunca `2.500000`).
- Zero negativo normalizado para zero simples (`0`, nunca `-0`).
- No máximo 6 casas decimais.
- Campos adicionais não existem na v1; clientes devem ignorar campos
  desconhecidos (extensões compatíveis futuras são aditivas).
- A resposta de sucesso **nunca** contém `error`, e a resposta de erro **nunca**
  contém `result` (não existe resultado parcial).

---

## 5. Formato único de erro

Todas as respostas de erro (`4xx` e `5xx`), em **todas** as rotas, usam
exatamente o mesmo objeto:

```json
{"error":{"code":"DIVISION_BY_ZERO","message":"O campo 'b' (divisor) não pode ser zero.","field":"b"}}
```

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `error.code` | string (`enum`) | Sim | Código de erro **estável**, em maiúsculas com `snake_case` da tabela da secção [6](#6-mapeamento-de-códigos-http). É o único campo que os clientes podem usar em lógica de decisão. |
| `error.message` | string | Sim | Mensagem legível, em português, adequada a ser mostrada a um humano. Texto livre: **não** é contrato estável, não deve ser comparado por igualdade nem usado para decidir fluxos. |
| `error.field` | string | Não | Nome do campo do pedido a que o erro é atribuível (`operation`, `a`, `b`, ou o nome de um campo desconhecido). Presente apenas quando o erro é atribuível a um campo concreto; nos restantes casos é **omitido** (não é enviado como `null`). |

Regras:

- Um erro nunca devolve `result`, nem valores parciais, nem um array de erros.
- `error.code` é sempre um dos códigos da tabela da secção 6; novos códigos só
  podem ser acrescentados de forma compatível (secção
  [13](#13-versionamento-e-evolução-do-contrato)).
- Em `500 INTERNAL_ERROR` a mensagem é uma frase genérica (ver secção
  [10](#10-erros-internos-e-exposição-de-detalhes)) e `error.field` é omitido.
- Nos erros `405 METHOD_NOT_ALLOWED`, a resposta inclui o cabeçalho HTTP `Allow`
  com a lista de métodos permitidos na rota (ver secção 6).

---

## 6. Mapeamento de códigos HTTP

| HTTP | `error.code` | Situação | `error.field` |
| --- | --- | --- | --- |
| `200 OK` | — | Operação executada com sucesso. Corpo: `{"result":<número>}`. | — |
| `400 Bad Request` | `INVALID_REQUEST_BODY` | Corpo ausente ou vazio; JSON malformado; corpo que não é um objeto JSON; `Content-Type` diferente de `application/json`; campos desconhecidos; corpo maior que 8192 bytes. | Presente apenas quando o problema é um campo desconhecido (nome desse campo). |
| `422 Unprocessable Entity` | `VALIDATION_ERROR` | `operation` em falta ou inválido; `a`/`b` em falta, `null`, não numéricos, não finitos, fora dos limites de grandeza ou com mais de 6 casas decimais significativas. | Sempre presente: `operation`, `a` ou `b`. |
| `422 Unprocessable Entity` | `DIVISION_BY_ZERO` | `operation = "divide"` e `b = 0` (incluindo `-0`, `0.0`, `0 ÷ 0`). **Código HTTP e código de erro exclusivos deste cenário.** | Sempre `"b"`. |
| `422 Unprocessable Entity` | `RESULT_OUT_OF_RANGE` | Os operandos são válidos, mas o resultado matemático excede o domínio (valor absoluto maior que `999999999.999999`). Nenhum resultado é devolvido. | Omitido. |
| `404 Not Found` | `NOT_FOUND` | Rota inexistente (incluindo variantes do caminho documentado). | Omitido. |
| `405 Method Not Allowed` | `METHOD_NOT_ALLOWED` | Método HTTP não suportado numa rota existente. Resposta **obrigatoriamente** com cabeçalho `Allow` (ver abaixo). | Omitido. |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Erro interno inesperado. Mensagem genérica, sem detalhes internos. | Omitido. |

Notas de mapeamento:

- `400` é usado para problemas de **formato do transporte** (o corpo não é um
  pedido JSON válido ou contém campos não previstos).
- `422` é usado para problemas de **conteúdo/semântica** do pedido já
  descodificado (campos inválidos, divisão por zero, resultado fora de limites).
- Não são usados `401`, `403`, `409` nem `415` na v1 (não há autenticação,
  conflitos nem negociação de conteúdo; um `Content-Type` incorreto é `400`).
- `405 Method Not Allowed` e respetivo cabeçalho `Allow`:

| Rota | Métodos permitidos | `Allow` | Métodos rejeitados com 405 |
| --- | --- | --- | --- |
| `/api/v1/calculate` | `POST` | `Allow: POST` | `GET`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS` e qualquer outro |
| `/health` | `GET` | `Allow: GET` | `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS` e qualquer outro |

```http
DELETE /api/v1/calculate HTTP/1.1
```

```http
HTTP/1.1 405 Method Not Allowed
Content-Type: application/json; charset=utf-8
Allow: POST

{"error":{"code":"METHOD_NOT_ALLOWED","message":"O método HTTP 'DELETE' não é permitido nesta rota. Métodos permitidos: POST."}}
```

---

## 7. Tratamento numérico (política de precisão e arredondamento)

Esta secção fixa a política numérica. É **normativa**: a implementação e os testes
têm de reproduzir exatamente estes resultados.

### 7.1 Tipo numérico aceite

- Apenas **números JSON**: inteiros (`0`, `42`, `-7`) e decimais (`1.5`, `-0.25`,
  `2.000001`).
- Strings numéricas (`"1.5"`), `null`, booleanos, arrays e objetos são rejeitados.
- Notação científica (`1e3`, `2.5E-2`) é aceite **na entrada** por ser um número
  JSON válido, e é sempre normalizada para decimal simples na resposta
  (`1000`, `0.025`).
- Valores não finitos (ex.: `1e400`) são rejeitados com `422 VALIDATION_ERROR`.

### 7.2 Limites de grandeza (domínio numérico)

Aplica-se a **operandos e resultados**, sem exceções:

| Regra | Valor |
| --- | --- |
| Grandeza máxima (valor absoluto) | `999999999.999999` (estritamente inferior a `1000000000`) |
| Casas decimais máximas | **6**, contadas após remoção de zeros finais (`1.5000000` é aceite como `1.5`; `1.0000001` é rejeitado) |
| Dígitos significativos máximos | 15 (9 dígitos inteiros + 6 decimais) |
| Precisão mínima representável | `0.000001`; resultados de valor absoluto inferior a `0.0000005` arredondam para `0` |

- Um operando fora deste domínio produz `422 VALIDATION_ERROR` com o respetivo
  `field`.
- Se os operandos forem válidos mas o resultado matemático (antes de arredondar)
  cair fora do domínio, a resposta é `422 RESULT_OUT_OF_RANGE`, sem qualquer
  resultado. Exemplos: `multiply` de `999999999` por `2`; `add` de `999999999` e
  `1`; `divide` de `999999999` por `0.000001`.
- Overflow e underflow de tipos internos da linguagem **não** podem resultar em
  `500`: têm de ser detetados e mapeados para `RESULT_OUT_OF_RANGE` (resultado) ou
  `VALIDATION_ERROR` (operando).

### 7.3 Aritmética e precisão

- A semântica é de **aritmética decimal exata em base 10** sobre valores com 6
  casas decimais (ou seja, como se os operandos fossem inteiros escalados por
  `1000000`). Não é permitido devolver o resultado da aritmética binária de vírgula
  flutuante quando diferir do resultado decimal exato.
- A adição e a subtração de operandos com ≤ 6 casas decimais são exatas.
- O produto de dois operandos com ≤ 6 casas decimais pode ter até 12 casas
  decimais: é arredondado uma única vez, para 6 casas, pelas regras de 7.4.
- O quociente pode ser uma dízima infinita: é arredondado uma única vez, para 6
  casas, pelas regras de 7.4.
- Não há arredondamento intermédio: cada operação produz um único resultado final,
  arredondado uma única vez.
- O resultado é calculado de forma independente em cada pedido; se dois pedidos
  iguais produzirem resultados diferentes, o comportamento é um defeito.

### 7.4 Política de arredondamento

- Arredondamento **meio-afastado-de-zero** (*half-up away from zero*) à 6.ª casa
  decimal, aplicado ao resultado final de cada operação:
  - uma metade exata (`...0000005`) arredonda para cima em valor absoluto;
  - `0.0000015` → `0.000002`; `-0.0000015` → `-0.000002`.
- Só o resultado é arredondado; os operandos nunca são arredondados (um operando
  com mais de 6 casas decimais é rejeitado, não arredondado).
- O resultado é o único valor serializado; não existem campos de precisão, escala
  ou arredondamento na resposta.

### 7.5 Formato de serialização do resultado

- Número JSON decimal, ponto decimal, sem separadores de milhares, sem notação
  científica.
- Sem zeros decimais finais (`4`, `2.5`, `0.02`, `33.333333`).
- Zero negativo normalizado para `0`.
- Máximo 6 casas decimais; máximo 9 dígitos inteiros.

### 7.6 Tabela de referência (casos normativos)

| `operation` | `a` | `b` | `result` (literal JSON) | Nota |
| --- | --- | --- | --- | --- |
| `add` | `1.5` | `2.25` | `3.75` | exemplo canónico |
| `add` | `0.1` | `0.2` | `0.3` | aritmética decimal exata |
| `add` | `999999999` | `1` | — | `422 RESULT_OUT_OF_RANGE` |
| `subtract` | `5` | `8` | `-3` | primeiro menos segundo |
| `subtract` | `0.3` | `0.1` | `0.2` | aritmética decimal exata |
| `subtract` | `1.000001` | `1` | `0.000001` | 6 casas decimais |
| `subtract` | `-0.5` | `0.5` | `-1` | resultado inteiro negativo |
| `multiply` | `0.1` | `0.2` | `0.02` | não `0.020000000000000004` |
| `multiply` | `0.5` | `0.000003` | `0.000002` | metade exata, arredonda para cima |
| `multiply` | `-0.5` | `0.000003` | `-0.000002` | meio-afastado-de-zero |
| `multiply` | `0` | `-5` | `0` | zero negativo normalizado |
| `multiply` | `999999999` | `2` | — | `422 RESULT_OUT_OF_RANGE` |
| `divide` | `10` | `4` | `2.5` | quociente exato |
| `divide` | `1` | `3` | `0.333333` | dízima, arredondada para baixo |
| `divide` | `2` | `3` | `0.666667` | dízima, arredondada para cima |
| `divide` | `-2` | `3` | `-0.666667` | sinal preservado |
| `divide` | `3` | `2000000` | `0.000002` | arredondamento de metade exata |
| `divide` | `10` | `0` | — | `422 DIVISION_BY_ZERO`, `field: "b"` |
| `divide` | `0` | `0` | — | `422 DIVISION_BY_ZERO`, `field: "b"` |

### 7.7 Critério de verificação nos testes

- O corpo é comparado semanticamente após descodificação JSON, **exceto** o
  literal do número em `result`, que tem de coincidir com a serialização canónica
  de 7.5 (ex.: `{"result":0.02}`, não `{"result":2.0E-2}`).
- Em respostas de erro, os testes assertam o código HTTP, `error.code` e
  `error.field` (presença/ausência e valor). `error.message` é verificado apenas
  como texto não vazio, em português, e nunca por igualdade.
- Cada linha da tabela de 7.6 tem de estar coberta por, pelo menos, um teste.

---

## 8. Precedência de validação

A ordem abaixo é normativa e garante que um mesmo pedido inválido produz sempre a
mesma resposta (determinismo). A primeira regra que falhar determina a resposta; as
restantes não são avaliadas.

1. **Rota e método**: rota inexistente → `404 NOT_FOUND`; rota existente com método
   não permitido → `405 METHOD_NOT_ALLOWED` (com `Allow`).
2. **Transporte**: `Content-Type` ausente/incorreto, corpo ausente ou vazio, corpo
   maior que 8192 bytes, JSON malformado, corpo que não é objeto JSON, campos
   desconhecidos → `400 INVALID_REQUEST_BODY`.
3. **`operation`**: em falta, `null`, não string ou fora de
   `{add, subtract, multiply, divide}` → `422 VALIDATION_ERROR`,
   `field: "operation"`.
4. **`a`**: em falta, `null`, não numérico, não finito, fora do domínio ou com mais
   de 6 casas decimais significativas → `422 VALIDATION_ERROR`, `field: "a"`.
5. **`b`**: mesmas regras de `a` → `422 VALIDATION_ERROR`, `field: "b"`.
6. **Divisão por zero**: `operation = "divide"` e `b = 0` → `422 DIVISION_BY_ZERO`,
   `field: "b"`.
7. **Domínio do resultado**: resultado fora de `|v| ≤ 999999999.999999` →
   `422 RESULT_OUT_OF_RANGE`.
8. **Cálculo**: execução da operação → `200 OK` com `{"result": <número>}`.
9. **Falha inesperada** em qualquer ponto acima (incluindo as regras 1–8) →
   `500 INTERNAL_ERROR` com mensagem genérica.

Consequências úteis (casos-limite documentados):

- `{"operation":"divide","a":1,"b":"abc"}` → `422 VALIDATION_ERROR`,
  `field: "b"` (o passo 5 ocorre antes do passo 6).
- `{"operation":"divide","a":"abc","b":0}` → `422 VALIDATION_ERROR`,
  `field: "a"` (passo 4 antes dos passos 5 e 6).
- `{"operation":"divide","a":1,"b":0,"c":1}` → `400 INVALID_REQUEST_BODY`,
  `field: "c"` (passo 2 antes de tudo o resto).
- `GET /api/v1/calculate` → `405 METHOD_NOT_ALLOWED` (passo 1, antes de qualquer
  validação de corpo).

---

## 9. Rota operacional `GET /health`

- **Método e rota**: `GET /health`
- **Pedido**: sem corpo.
- **Sucesso**: `200` com `{"status":"ok"}`.
- **Erros**: `405 METHOD_NOT_ALLOWED` (com `Allow: GET`) para outros métodos;
  `500 INTERNAL_ERROR` em falha inesperada.
- Não toca em estado partilhado nem em dependências externas; não é afetada pelos
  limites numéricos da secção 7.

---

## 10. Erros internos e exposição de detalhes

Quando ocorre um erro interno inesperado, a resposta é **sempre**:

```http
HTTP/1.1 500 Internal Server Error
Content-Type: application/json; charset=utf-8

{"error":{"code":"INTERNAL_ERROR","message":"Ocorreu um erro interno inesperado."}}
```

Proibições explícitas no corpo de qualquer resposta (`4xx` ou `5xx`):

- sem stack trace, mensagens de exceção, nomes de classes ou ficheiros;
- sem caminhos de ficheiros ou diretórios do servidor;
- sem versões de software, variáveis de ambiente, parâmetros de configuração,
  DSNs, credenciais ou tokens;
- sem `error.field` inventado para erros internos.

Os detalhes técnicos podem (e devem) ser registados em log no servidor, nunca no
corpo da resposta. Qualquer exceção não tratada, *warning* ou *notice* PHP que
escape ao fluxo normal tem de ser convertida em `500 INTERNAL_ERROR` com o corpo
acima — nunca em HTML, nunca em corpo vazio.

---

## 11. Exemplos completos

```bash
# Adição
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"add","a":1.5,"b":2.25}'
# 200 {"result":3.75}

# Subtração (primeiro menos segundo)
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"subtract","a":5,"b":8}'
# 200 {"result":-3}

# Multiplicação
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"multiply","a":0.1,"b":0.2}'
# 200 {"result":0.02}

# Divisão
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":1,"b":3}'
# 200 {"result":0.333333}

# Divisão por zero
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"divide","a":10,"b":0}'
# 422 {"error":{"code":"DIVISION_BY_ZERO","message":"...","field":"b"}}

# Operando em falta
curl -s -i -X POST http://localhost:8080/api/v1/calculate \
  -H 'Content-Type: application/json' \
  -d '{"operation":"add","a":1}'
# 422 {"error":{"code":"VALIDATION_ERROR","message":"...","field":"b"}}

# Método não permitido
curl -s -i -X GET http://localhost:8080/api/v1/calculate
# 405 Allow: POST {"error":{"code":"METHOD_NOT_ALLOWED","message":"..."}}

# Estado do serviço
curl -s -i http://localhost:8080/health
# 200 {"status":"ok"}
```

---

## 12. Decisões assumidas (pressupostos em aberto)

Os pontos abaixo estavam em aberto no âmbito desta tarefa. Ficam **decididos** para
a v1 (contrato congelado); se algum for revertido, este documento tem de subir de
versão e as tarefas de implementação/testes têm de ser revistas.

| # | Pressuposto | Decisão assumida | Impacto se for alterado |
| --- | --- | --- | --- |
| 1 | Versão mínima de PHP | **PHP 8.1+**, alinhado com o README e com a matriz de CI (`8.1`, `8.2`, `8.3`). É permitida sintaxe e funções de 8.1+; nada exclusivo de 8.2/8.3. | Alterar a versão mínima obriga a revisitar a matriz de CI e o `require.php` do `composer.json`. |
| 2 | Extensões PHP | Obrigatórias: `json` (nativa) e `mbstring`. `bcmath` **não** é assumida como disponível: a implementação deve obter a aritmética decimal exata sem depender dela (ex.: inteiros de 64 bits escalados por `10^6`). Se optar por `bcmath`, tem de a declarar em `composer.json` e no CI. | A escolha é da tarefa de implementação; a semântica de 7.3–7.5 não muda. |
| 3 | Framework / roteador | **Sem framework e sem roteador externo** na v1: PHP puro com um *front controller* (`public/index.php`) e um roteador mínimo (mapa `método + caminho → handler`). Justificação: duas rotas, sem ORM e sem autenticação — menos superfície e menos dependências a validar em CI. | Introduzir um framework não altera este contrato, desde que status, corpos e formato de erro se mantenham. |
| 4 | Localização dos operandos | **Corpo JSON** (`application/json`) em `POST /api/v1/calculate`. Query string **não** é suportada (é ignorada). Justificação: números JSON preservam tipo e precisão, evitam ambiguidade de *encoding* e permitem validação *fail-closed*. | Suportar query string seria uma extensão aditiva (nova forma de pedido), a documentar em nova versão minor do contrato. |
| 5 | Rota única vs. rota por operação | **Rota única** `POST /api/v1/calculate` com `operation` obrigatório, alinhada com o README existente. As alternativas (`/add`, `/subtract`, …) foram descartadas por multiplicarem rotas, validações e formatos de erro a manter consistentes. | Criar rotas por operação seria uma adição compatível (novos caminhos), sem quebrar este contrato. |
| 6 | Autenticação | **Nenhuma** na v1 (serviço interno). `401`/`403` não são usados. | Se for exigida autenticação, o formato de erro mantém-se e passa a incluir `401`/`403` com novos `error.code`. |
| 7 | Persistência / estado | **Nenhuma**: operações puras, sem base de dados, sem sessões, sem cache partilhada. Garante determinismo e idempotência. | Introduzir estado quebraria o critério de repetibilidade do mesmo pedido. |
| 8 | Transporte | HTTP/1.1 em texto claro no servidor de desenvolvimento (`php -S localhost:8080 -t public`); TLS é responsabilidade da infraestrutura onde a API for publicada. | Sem impacto no contrato. |
| 9 | `Content-Type` do pedido | Obrigatório `application/json`; `charset` e outros parâmetros são ignorados. `415` não é usado (um tipo incorreto é `400 INVALID_REQUEST_BODY`). | Passar a devolver `415` seria uma alteração incompatível para clientes que testam `400`. |
| 10 | Idioma das mensagens | Mensagens de erro em **português (pt-PT)**; códigos de erro e identificadores em inglês. | Alterar o idioma das mensagens não quebra o contrato (não são estáveis), mas afeta testes que verifiquem texto. |

---

## 13. Versionamento e evolução do contrato

- **Versão da API**: prefixo de caminho `/api/v1`. Uma alteração incompatível
  obriga a `/api/v2` (novo prefixo, com `v1` disponível durante a migração).
- **Versão do documento**: `MAJOR.MINOR.PATCH` (versionamento semântico aplicado ao
  contrato).
  - `PATCH`: correções editoriais, clarificações sem alteração de comportamento.
  - `MINOR`: adições compatíveis — novos `error.code` para cenários novos, novos
    campos opcionais no pedido, novos campos na resposta (clientes devem ignorá-los).
  - `MAJOR`: alterações incompatíveis — renomear campos (`a`, `b`, `result`,
    `error.*`), remover ou mudar códigos HTTP, mudar a política numérica, mudar o
    formato de erro.
- **Compatibilidade**: os clientes devem basear decisões apenas em: código HTTP,
  `error.code`, `error.field` e `result`. Não devem depender de `error.message` nem
  de campos não documentados.
- **Rastreabilidade**: qualquer PR que altere a implementação, os testes ou este
  contrato deve atualizar, no mesmo PR, este documento e o
  `calculator.openapi.yaml`.

---

## 14. Rastreabilidade (critérios de aceitação → secções)

| Critério de aceitação | Onde está definido |
| --- | --- |
| Para cada operação: método, rota, pedido, resposta de sucesso e erros possíveis | Secções 2 (2.1–2.4), 3, 4, 6 |
| Formato único de erro, reutilizável, com código estável e mensagem legível | Secções 5, 6 |
| Divisão por zero com código HTTP e código de erro explícitos | Secções 2.4, 5, 6 (`422` + `DIVISION_BY_ZERO`), 7.6 |
| Política de precisão, arredondamento e limites de grandeza | Secção 7 (7.1–7.7) |
| Pressupostos: versão de PHP, framework/roteador, localização dos operandos | Secção 12 (linhas 1, 3, 4) |
| Consistência de rotas e formatos entre operações | Secções 2, 3, 4, 5 (rota única, três campos fixos, `result` único, erro único) |
| Método não suportado → 405 com métodos permitidos | Secção 6 (`Allow: POST` / `Allow: GET`) |
| Repetibilidade sem estado partilhado | Secções 1, 2, 7.3 |
| Erro interno genérico, sem detalhes internos | Secção 10 |
| Documentação consultável com o contrato completo | Este documento + `calculator.openapi.yaml` |

---

## 15. Alterações

| Versão | Alteração |
| --- | --- |
| `1.0.0` | Versão inicial publicada: rota única `POST /api/v1/calculate` (`add`, `subtract`, `multiply`, `divide`), `GET /health`, formato único de sucesso (`result`), formato único de erro (`error.code`/`error.message`/`error.field`), mapeamento de códigos HTTP, política numérica decimal exata com 6 casas e arredondamento meio-afastado-de-zero, limites de grandeza, precedência de validação e decisões assumidas. |

---

## 16. Ficheiros relacionados

- [`docs/api/calculator.openapi.yaml`](./calculator.openapi.yaml) — especificação
  OpenAPI 3.0.3 equivalente a este documento (consumível por ferramentas).
- [`README.md`](../../README.md) — stack, arranque local e CI.
