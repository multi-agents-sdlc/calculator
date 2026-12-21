<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Fabrica de respostas de erro com um envelope estavel:
 * {"error": {"code": "...", "message": "...", ...}}.
 *
 * O "code" e um identificador estavel para consumidores programaticos; a
 * "message" e legivel por humanos e nunca expoe detalhes internos.
 */
final class ApiError
{
    /**
     * @param array<string, mixed> $context Campos adicionais do envelope de erro (ex.: "field").
     */
    public static function response(int $status, string $code, string $message, array $context = []): Response
    {
        return Response::json(
            ['error' => ['code' => $code, 'message' => $message] + $context],
            $status,
        );
    }
}
