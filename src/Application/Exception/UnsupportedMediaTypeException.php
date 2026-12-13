<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

use RuntimeException;

/**
 * O pedido não usa o Content-Type previsto no contrato (`application/json`).
 */
final class UnsupportedMediaTypeException extends RuntimeException implements ApiException
{
    public function errorCode(): string
    {
        return 'UNSUPPORTED_MEDIA_TYPE';
    }

    public function field(): ?string
    {
        return 'content-type';
    }
}
