# ADR 0001 — Resultado como número JSON e precisão `float` do PHP

- **Estado:** Aceite
- **Âmbito:** contrato de `POST /api/add`, `POST /api/subtract`, `POST /api/multiply`
  e `POST /api/divide` (`openapi.yaml`), definido na subtask de contrato OpenAPI e
  esqueleto do projeto PHP.

## Contexto

A API tem de devolver o resultado de operações aritméticas básicas a clientes
heterogéneos (frontend JavaScript, serviços internos). As alternativas em cima da
mesa eram:

1. **Número JSON (`type: number`)** com cálculo em `float` do PHP.
2. **String decimal** (ex.: `"2.5"`) com cálculo em `bcmath`/`gmp` a precisão fixa.
3. **String formatada** com número fixo de casas decimais.

Os critérios de aceitação da User Story exigem explicitamente que o resultado
seja devolvido como **número JSON** e que o cálculo seja efetuado com a precisão
numérica nativa do PHP (`float`).

## Decisão

1. **Formato:** o campo `result` é sempre um número JSON (`{"result": 2.5}`),
   nunca uma string, e é o único campo do corpo de sucesso (`200`).
2. **Tipo de cálculo:** os operandos são convertidos para `float` (IEEE-754 de
   64 bits, *double precision*, que é o tipo `float` do PHP) e o resultado é
   devolvido tal como o PHP o produz.
3. **Sem arredondamento adicional:** a API não aplica `round()`, truncagem nem
   formatação. A serialização usa `json_encode` com a configuração por omissão do
   PHP 8.1+ (`serialize_precision = -1`), que emite a representação decimal mais
   curta que faz *round-trip* exato para o mesmo `double`.
4. **Inteiros e decimais partilham o tipo JSON `number`:** `2 + 3` pode ser
   emitido como `5` e `10 / 4` como `2.5`. O contrato garante apenas
   `type: number`; clientes não devem assumir `integer` nem `string`.
5. **Divisão por zero é um erro de contrato, não um valor:** `b == 0` (incluindo
   `-0.0`) resulta em `400` com `code: "DIVISION_BY_ZERO"` e sem o campo
   `result`. Nunca é devolvido `INF`, `-INF` ou `NAN`, porque não são
   representáveis em JSON.

## Consequências

- **Aritmética binária:** resultados como `0.1 + 0.2` devolvem
  `0.30000000000000004`. É o comportamento esperado e documentado, não um bug;
  clientes que comparem valores devem usar tolerância (`abs(x - y) < 1e-9`), não
  igualdade exata.
- **Sem exatidão decimal:** não é adequado para valores monetários. Se no futuro
  for necessário cálculo decimal exato, será preciso um novo contrato (por
  exemplo `result` como string decimal) e uma versão nova da API, por ser uma
  mudança incompatível.
- **Valores não finitos:** `INF`/`NAN` não são serializáveis em JSON
  (`json_encode` falha). Os handlers devem validar a finitude dos operandos e do
  resultado e mapear esses casos para o envelope de erro (`VALIDATION_ERROR` ou
  `INTERNAL_ERROR`), nunca para um corpo vazio.
- **Rede de segurança no transporte:** `App\Http\Response::json()` deteta falhas
  de `json_encode` e responde `500` com `INTERNAL_ERROR` em JSON válido, pelo que
  o header `Content-Type: application/json` e um corpo JSON válido são garantidos
  em qualquer caminho.
- **Precisão de entrada:** a conversão de `int` para `float` é exata até 2^53;
  acima disso há perda de precisão, coerente com o tipo `float` assumido no
  contrato.
