<?php

declare(strict_types=1);

namespace Calculator\Application;

/**
 * Caso de uso já validado: operação a executar e os dois operandos.
 *
 * É o único input que o serviço de cálculo recebe, o que mantém a camada de
 * aplicação independente do transporte HTTP.
 */
final class CalculateCommand
{
    public function __construct(
        public readonly Operation $operation,
        public readonly float $left,
        public readonly float $right
    ) {
    }
}
