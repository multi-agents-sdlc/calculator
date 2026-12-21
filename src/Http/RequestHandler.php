<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Ponto de entrada de uma rota: converte um Request num Response.
 */
interface RequestHandler
{
    public function handle(Request $request): Response;
}
