<?php

declare(strict_types=1);

namespace Calculator\Application\Exception;

use RuntimeException;

/**
 * A operação ainda não está implementada nesta versão do serviço.
 *
 * Usada pelo esqueleto: o pedido é válido segundo o contrato, mas a aritmética
 * só é adicionada nas tarefas seguintes. Mapeia para `501` e nunca para uma
 * falha de processo.
 */
final class OperationNotImplementedException extends RuntimeException implements ApiException
{
    public function errorCode(): string
    {
        return 'OPERATION_NOT_IMPLEMENTED';
    }

    public function field(): ?string
    {
        return null;
    }
}
