<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

use DomainException;

/**
 * Divisão por zero: regra de domínio violada, não é uma falha interna.
 *
 * Garante que a API nunca devolve `Infinity` ou `NaN` como resultado.
 */
final class DivisionByZeroException extends DomainException implements ApiException
{
    public static function forDivideOperation(): self
    {
        return new self("O divisor ('right') deve ser diferente de zero.");
    }

    public function errorCode(): string
    {
        return 'DIVISION_BY_ZERO';
    }

    public function field(): ?string
    {
        return 'right';
    }
}
