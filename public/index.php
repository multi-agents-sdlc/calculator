<?php

declare(strict_types=1);

use App\Http\ApiError;
use App\Http\Request;
use App\Http\Response;
use App\Http\Routes;

ini_set('display_errors', '0');
error_reporting(E_ALL);

$autoload = __DIR__ . '/../vendor/autoload.php';

if (!is_file($autoload)) {
    http_response_code(500);
    header('Content-Type: ' . Response::CONTENT_TYPE);
    echo '{"error":{"code":"dependencies_missing","message":"Dependencias nao instaladas. Execute composer install."}}';
    exit;
}

require $autoload;

$request = Request::fromGlobals();

try {
    $response = Routes::kernel()->handle($request);
} catch (\Throwable $exception) {
    error_log('[calculator-api] Falha inesperada: ' . $exception->getMessage());
    $response = ApiError::response(500, 'internal_error', 'Erro interno do servidor.');
}

$response->send();
