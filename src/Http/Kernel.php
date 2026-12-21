<?php

declare(strict_types=1);

namespace App\Http;

use Throwable;

/**
 * Fronteira HTTP da aplicacao: garante que qualquer requisicao termina com uma
 * resposta JSON valida, mesmo que um handler lance uma excecao nao tratada.
 */
final class Kernel
{
    public function __construct(private readonly Router $router)
    {
    }

    public function handle(Request $request): Response
    {
        try {
            return $this->router->dispatch($request);
        } catch (Throwable $exception) {
            error_log(sprintf('[calculator-api] Erro nao tratado: %s', $exception->getMessage()));

            return ApiError::response(500, 'internal_error', 'Erro interno do servidor.');
        }
    }
}
