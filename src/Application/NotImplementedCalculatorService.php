<?php

declare(strict_types=1);

namespace Calculator\Application;

use Calculator\Application\Exception\OperationNotImplementedException;

/**
 * Implementação transitória do esqueleto do serviço: não executa aritmética.
 *
 * Devolve um erro documentado (`OPERATION_NOT_IMPLEMENTED`, HTTP 501) em vez de
 * uma falha de processo, mantendo a API coerente com o contrato enquanto as
 * operações não são implementadas.
 */
final class NotImplementedCalculatorService implements CalculatorService
{
    public function calculate(Operation $operation, float $left, float $right): float
    {
        throw new OperationNotImplementedException(
            sprintf("A operação '%s' ainda não está implementada nesta versão da API.", $operation->value)
        );
    }
}
