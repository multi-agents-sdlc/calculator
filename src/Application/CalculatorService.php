<?php

declare(strict_types=1);

namespace Calculator\Application;

use Calculator\Application\Exception\DivisionByZeroException;

/**
 * Porta de domínio para a aritmética da calculadora.
 *
 * A implementação concreta aplica as regras; os handlers HTTP apenas traduzem
 * pedidos e respostas. Nesta iteração existe apenas
 * {@see NotImplementedCalculatorService}.
 */
interface CalculatorService
{
    /**
     * Executa a operação sobre os dois operandos em dupla precisão IEEE 754.
     *
     * @throws DivisionByZeroException quando a operação é `divide` e `$right` é zero
     * @throws Exception\OperationNotImplementedException quando a operação ainda não existe
     */
    public function calculate(Operation $operation, float $left, float $right): float;
}
