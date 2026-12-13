<?php

declare(strict_types=1);

namespace Calculator\Application;

/**
 * Operações aritméticas suportadas pelo contrato OpenAPI.
 *
 * Os valores (`add`, `subtract`, `multiply`, `divide`) são parte do contrato
 * publicado em `openapi/calculator-api.yaml` e não devem ser alterados sem uma
 * evolução versionada da API.
 */
enum Operation: string
{
    case Add = 'add';
    case Subtract = 'subtract';
    case Multiply = 'multiply';
    case Divide = 'divide';

    /**
     * @return list<string> valores aceites pelo contrato
     */
    public static function values(): array
    {
        return array_map(
            static fn (self $operation): string => $operation->value,
            self::cases()
        );
    }
}
