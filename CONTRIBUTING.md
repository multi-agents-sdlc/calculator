# Contribuir

## Preparar o ambiente

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

## Antes de abrir um Pull Request

```bash
ruff check .           # lint; deve terminar com codigo de saida 0
ruff format --check .  # formatacao; nao deve reportar ficheiros a reformatar
pytest                 # suite de testes; deve passar por completo
```

Para corrigir automaticamente a maioria das violacoes:

```bash
ruff check --fix .
ruff format .
```

## Regras de estilo

- Configuracao unica no `pyproject.toml` (`[tool.ruff]`, `[tool.ruff.lint]`, `[tool.ruff.format]`).
- `line-length = 100` e `target-version = "py311"` (alinhado com `requires-python = ">=3.11"`).
- Regras ativas: `E` (pycodestyle), `F` (pyflakes) e `I` (ordem de imports).
- Nao desativar regras `noqa` sem justificacao no proprio codigo ou na revisao.
- Codigo novo nao pode introduzir violacoes: `ruff check .` faz parte da verificacao.

## Testes

- `pytest` corre a suite a partir de `tests/`.
- Preferir testes pequenos e deterministicos, cobrindo sucesso, entrada invalida e
  comportamento observavel do ponto de entrada CLI.
