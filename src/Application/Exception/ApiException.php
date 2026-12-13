<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

/**
 * Erro cujo código é estável e faz parte do contrato OpenAPI.
 *
 * A mensagem destas exceções é considerada segura para devolver ao consumidor:
 * não deve conter stack traces, caminhos de ficheiros nem detalhes internos.
 */
interface ApiException
{
    /**
     * Código de erro documentado em `components.schemas.ErrorCode`.
     */
    public function errorCode(): string;

    /**
     * Campo do pedido a que o erro é atribuível, quando aplicável.
     */
    public function field(): ?string;
}
