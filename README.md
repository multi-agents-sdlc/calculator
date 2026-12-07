# calculator

Calculadora com histórico de cálculos: cada cálculo efetuado é guardado e o
utilizador pode remover cálculos antigos do histórico.

## Requisitos

- Node.js >= 20 (apenas APIs nativas; o projeto não tem dependências externas).

## Scripts

```bash
npm test        # suite de testes (node:test, sem dependências)
npm run typecheck # valida sintaxe/carregamento dos módulos e o contrato de src/index.js
```

## Arquitetura

Camadas explícitas, com dependências a apontar para o domínio:

| Camada | Ficheiro | Responsabilidade |
| --- | --- | --- |
| Domínio | `src/domain/history-entry.js` | Cria/normaliza entradas de histórico e protege invariantes (expressão, resultado, data, id). |
| Domínio | `src/domain/errors.js` | `ValidationError` (`HISTORY_INVALID_INPUT`) e `NotFoundError` (`HISTORY_ENTRY_NOT_FOUND`). |
| Aplicação | `src/application/calculation-history-service.js` | Casos de uso: guardar, listar, consultar, apagar. Não conhece framework nem storage. |
| Infraestrutura | `src/infrastructure/in-memory-history-repository.js` | Adapter da porta `HistoryRepository` (substituível por SQL/HTTP). |

## API de domínio

```js
import {
  CalculationHistoryService,
  InMemoryHistoryRepository,
} from './src/index.js';

const service = new CalculationHistoryService({ repository: new InMemoryHistoryRepository() });

// 1. Guardar o cálculo efetuado
const entry = await service.record({ expression: '10 / 4', result: 2.5 });

// 2. Apagar um cálculo específico
await service.delete(entry.id);

// 3. Apagar vários de uma vez (idempotente: ids inexistentes vão para missingIds)
await service.deleteMany([entry.id, 'outro-id']);

// 4. Apagar cálculos antigos anteriores a um instante (preserva o instante de corte)
const { removedCount, remaining } = await service.deleteOlderThan(new Date('2024-06-01T00:00:00.000Z'));

// 5. Apagar todo o histórico
await service.clear();
```

### Contratos

- `record(calculation)` → entrada imutável `{ id, expression, result, createdAt }` (datas em ISO-8601 UTC).
- `list()` → entradas da mais antiga para a mais recente.
- `getById(id)` / `delete(id)` → entrada; `NotFoundError` se não existir.
- `deleteMany(ids)` → `{ removed, removedCount, missingIds }`; nunca falha por id inexistente (seguro para repetição de rede).
- `deleteOlderThan(cutoff)` → `{ cutoff, removed, removedCount, remaining }`; apenas entradas **estritamente** anteriores ao corte.
- `clear()` → `{ removedCount, removed }`.

### Erros

| Erro | Quando | `code` |
| --- | --- | --- |
| `ValidationError` | id vazio, data inválida, expressão/resultado em falta ou fora dos limites | `HISTORY_INVALID_INPUT` |
| `NotFoundError` | o cálculo pedido não existe no histórico | `HISTORY_ENTRY_NOT_FOUND` |

A remoção decide "existia/não existia" dentro do adapter (`deleteById` devolve a
entrada removida ou `null`), pelo que dois pedidos concorrentes para o mesmo
cálculo resultam em um sucesso e um `NotFoundError`, sem corridas de
leitura-antes-de-escrita.
