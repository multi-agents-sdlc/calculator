<?php

declare(strict_types=1);

namespace App\Http\Handler;

use App\Http\Request;
use App\Http\RequestHandler;
use App\Http\Response;

/**
 * GET /health — verificacao de vida do servico.
 */
final class HealthHandler implements RequestHandler
{
    public function handle(Request $request): Response
    {
        return Response::json(['status' => 'ok']);
    }
}
