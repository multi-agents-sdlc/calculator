<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Códigos de erro estáveis do contrato (ver openapi.yaml, componente "Error").
 *
 * O valor de cada case é o que é serializado em {"error": {"code": ...}};
 * nunca deve ser alterado sem atualizar o contrato OpenAPI.
 */
enum ErrorCode: string
{
    case InvalidPayload = 'INVALID_PAYLOAD';
    case ValidationError = 'VALIDATION_ERROR';
    case DivisionByZero = 'DIVISION_BY_ZERO';
    case NotFound = 'NOT_FOUND';
    case MethodNotAllowed = 'METHOD_NOT_ALLOWED';
    case InternalError = 'INTERNAL_ERROR';
}
