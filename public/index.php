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
    // Neste ramo o autoloader ainda nao foi carregado: nao podemos referenciar
    // nenhuma classe PSR-4 (nem constantes de classes), pelo que o Content-Type
    // e o corpo JSON sao escritos com literais. O contrato exige sempre JSON.
    http_response_code(500);
    header('Content-Type: application/json');
    echo '{"error":{"code":"dependencies_missing","message":"Dependencias nao instaladas. Execute composer install."}}';
    exit;
}

require $autoload;

try {
    $request = Request::fromGlobals();
    $response = Routes::kernel()->handle($request);
} catch (\Throwable $exception) {
    error_log(sprintf(
        '[calculator-api] Falha inesperada: %s: %s',
        $exception::class,
        $exception->getMessage(),
    ));
    $response = ApiError::response(500, 'internal_error', 'Erro interno do servidor.');
}

$response->send();
