<?php

declare(strict_types=1);

namespace App\Controller;

use App\Http\Request;
use App\Http\Response;

/**
 * GET /api/health — confirma que o serviço está disponível.
 */
final class HealthController
{
    public function __invoke(Request $request): Response
    {
        return Response::json(['status' => 'ok']);
    }
}
