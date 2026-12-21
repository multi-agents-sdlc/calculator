<?php

declare(strict_types=1);

namespace App\Http;

use RuntimeException;
use Throwable;

/**
 * Erro esperado da aplicação (transporte ou domínio) que o Kernel converte no
 * envelope JSON padronizado {"error": {"code": ..., "message": ...}}.
 *
 * A mensagem é devolvida ao cliente, pelo que nunca deve conter detalhes
 * internos (stack traces, caminhos de ficheiros, credenciais).
 */
final class ApiException extends RuntimeException
{
    /**
     * @param array<string, string> $headers cabeçalhos adicionais da resposta (ex.: Allow num 405)
     */
    public function __construct(
        public readonly ErrorCode $errorCode,
        string $message,
        public readonly int $status = 400,
        public readonly array $headers = [],
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public static function notFound(string $message = 'Rota não encontrada.'): self
    {
        return new self(ErrorCode::NotFound, $message, 404);
    }

    /**
     * @param list<string> $allowedMethods métodos suportados para o caminho pedido
     */
    public static function methodNotAllowed(array $allowedMethods): self
    {
        return new self(
            ErrorCode::MethodNotAllowed,
            'Método não permitido para esta rota.',
            405,
            ['Allow' => implode(', ', $allowedMethods)],
        );
    }
}
