<?php

declare(strict_types=1);

namespace App\Application;

use App\Domain\Calculator;
use App\Domain\Operation;

/**
 * Caso de uso: executar uma operacao aritmetica sobre dois operandos.
 *
 * Nao conhece HTTP: recebe valores ja validados e devolve o resultado numerico
 * ou propaga a excecao de dominio que a fronteira HTTP traduz em resposta.
 */
final class CalculationService
{
    public function __construct(private readonly Calculator $calculator)
    {
    }

    public function calculate(Operation $operation, int|float $a, int|float $b): int|float
    {
        return match ($operation) {
            Operation::Add => $this->calculator->add($a, $b),
            Operation::Subtract => $this->calculator->subtract($a, $b),
            Operation::Multiply => $this->calculator->multiply($a, $b),
            Operation::Divide => $this->calculator->divide($a, $b),
        };
    }
}
