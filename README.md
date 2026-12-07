# Calculadora

Calculadora web (ES modules, sem dependências) que guarda o histórico dos cálculos
no dispositivo e permite consultá-lo a qualquer momento.

## Como correr

```bash
npm start          # http://127.0.0.1:4321
npm test           # testes com node:test
```

> A app usa ES modules, por isso tem de ser servida por HTTP (não abrir o `index.html` via `file://`).

## Funcionalidades

- Avaliação de expressões com `+ - * /`, parênteses, decimais e operadores unários.
- Cada cálculo bem-sucedido é guardado no histórico, do mais recente para o mais antigo.
- Histórico persistido em `localStorage` (`calculator.history.v1`), limitado aos 50 registos mais recentes.
- Estado vazio, erro de expressão junto ao campo, aviso de indisponibilidade de escrita e
  anúncios via `aria-live` para leitores de ecrã.
- Botão para limpar o histórico.

## Estrutura

```
index.html                          markup acessível da calculadora + histórico
src/calculator/evaluate.js          avaliação pura de expressões (tokenizer + shunting-yard)
src/history/historyStore.js         domínio do histórico (validação, limite, subscritores)
src/history/localStorageAdapter.js  adapters de persistência (localStorage / memória)
src/ui/historyView.js               transformações puras para a UI (rótulos, resumo)
src/ui/app.js                       ligação DOM <-> store
src/ui/main.js                      ponto de entrada do browser
scripts/serve.js                    servidor estático de desenvolvimento
tests/                              testes unitários (node:test)
```

## Testes

```bash
npm test
```

Cobrem avaliação de expressões, regras e persistência do histórico (incluindo dados
corrompidos e falhas de escrita) e a formatação apresentada na UI.
