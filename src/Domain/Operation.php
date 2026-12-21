<?php

declare(strict_types=1);

namespace App\Domain;

/**
 * Operacoes aritmeticas suportadas pelo contrato da API.
 *
 * O valor de cada case e tambem o segmento da rota correspondente
 * (POST /api/v1/{value}).
 */
enum Operation: string
{
    case Add = 'add';
    case Subtract = 'subtract';
    case Multiply = 'multiply';
    case Divide = 'divide';
}
