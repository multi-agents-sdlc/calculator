<?php

declare(strict_types=1);

namespace App\Http;

use App\Application\CalculationService;
use App\Domain\Calculator;
use App\Domain\Operation;
use App\Http\Handler\CalculateHandler;
use App\Http\Handler\HealthHandler;

/**
 * Tabela de rotas do contrato:
 *
 *   GET  /health
 *   POST /api/v1/add
 *   POST /api/v1/subtract
 *   POST /api/v1/multiply
 *   POST /api/v1/divide
 */
final class Routes
{
    public static function create(): Router
    {
        $service = new CalculationService(new Calculator());
        $router = new Router();

        $router->add('GET', '/health', new HealthHandler());

        foreach (Operation::cases() as $operation) {
            $router->add(
                'POST',
                '/api/v1/' . $operation->value,
                new CalculateHandler($operation, $service),
            );
        }

        return $router;
    }

    public static function kernel(): Kernel
    {
        return new Kernel(self::create());
    }
}
