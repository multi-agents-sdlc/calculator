<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

use RuntimeException;

/**
 * O corpo do pedido está ausente, não é JSON válido ou não é um objeto JSON.
 */
final class InvalidRequestBodyException extends RuntimeException implements ApiException
{
    public function errorCode(): string
    {
        return 'INVALID_REQUEST_BODY';
    }

    public function field(): ?string
    {
        return 'body';
    }
}
