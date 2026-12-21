<?php

declare(strict_types=1);

namespace App\Domain;

use App\Domain\Exception\DivisionByZeroException;

/**
 * Regras aritmeticas puras, sem qualquer dependencia de transporte HTTP.
 */
final class Calculator
{
    public function add(int|float $a, int|float $b): int|float
    {
        return $a + $b;
    }

    public function subtract(int|float $a, int|float $b): int|float
    {
        return $a - $b;
    }

    public function multiply(int|float $a, int|float $b): int|float
    {
        return $a * $b;
    }

    /**
     * @throws DivisionByZeroException quando o divisor e zero (inteiro ou decimal).
     */
    public function divide(int|float $a, int|float $b): int|float
    {
        if ((float) $b === 0.0) {
            throw new DivisionByZeroException('Divisao por zero nao e permitida.');
        }

        return $a / $b;
    }
}
