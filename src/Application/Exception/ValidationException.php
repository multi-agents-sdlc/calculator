<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

use InvalidArgumentException;

/**
 * Campo do pedido em falta, com tipo inválido ou fora do domínio aceite.
 */
final class ValidationException extends InvalidArgumentException implements ApiException
{
    public function __construct(
        private readonly string $invalidField,
        string $message
    ) {
        parent::__construct($message);
    }

    public function errorCode(): string
    {
        return 'VALIDATION_ERROR';
    }

    public function field(): ?string
    {
        return $this->invalidField;
    }
}
