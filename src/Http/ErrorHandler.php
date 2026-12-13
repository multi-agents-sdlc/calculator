<?php

declare(strict_types=1);

namespace Calculator\Http;

use Calculator\Application\Exception\ApiException;
use Calculator\Application\Exception\DivisionByZeroException;
use Calculator\Application\Exception\InvalidRequestBodyException;
use Calculator\Application\Exception\OperationNotImplementedException;
use Calculator\Application\Exception\UnsupportedMediaTypeException;
use Calculator\Application\Exception\ValidationException;
use Throwable;

/**
 * Traduz exceções em respostas de erro do contrato (`ErrorResponse`).
 *
 * Só os erros conhecidos expõem a sua mensagem; qualquer outra falha é
 * convertida num `500 INTERNAL_ERROR` genérico, sem stack trace nem detalhes
 * internos.
 */
final class ErrorHandler
{
    public function handle(Throwable $error): Response
    {
        if (!$error instanceof ApiException) {
            return Response::json(500, self::payload(
                'INTERNAL_ERROR',
                'Ocorreu um erro interno inesperado.',
                null
            ));
        }

        return Response::json(self::statusFor($error), self::payload(
            $error->errorCode(),
            $error->getMessage(),
            $error->field()
        ));
    }

    public function notFound(string $path): Response
    {
        return Response::json(404, self::payload(
            'NOT_FOUND',
            sprintf("O recurso '%s' não existe nesta API.", $path),
            null
        ));
    }

    /**
     * @param list<string> $allowedMethods
     */
    public function methodNotAllowed(string $method, string $path, array $allowedMethods): Response
    {
        return Response::json(
            405,
            self::payload(
                'METHOD_NOT_ALLOWED',
                sprintf("O método %s não é suportado em %s.", $method, $path),
                null
            ),
            ['Allow' => implode(', ', $allowedMethods)]
        );
    }

    private static function statusFor(ApiException $error): int
    {
        return match (true) {
            $error instanceof ValidationException => 400,
            $error instanceof InvalidRequestBodyException => 400,
            $error instanceof UnsupportedMediaTypeException => 415,
            $error instanceof DivisionByZeroException => 422,
            $error instanceof OperationNotImplementedException => 501,
            default => 500,
        };
    }

    /**
     * @return array{error: array<string, string>}
     */
    private static function payload(string $code, string $message, ?string $field): array
    {
        $error = [
            'code' => $code,
            'message' => $message,
        ];

        if ($field !== null) {
            $error['field'] = $field;
        }

        return ['error' => $error];
    }
}
