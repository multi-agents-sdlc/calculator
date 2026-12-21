<?php

declare(strict_types=1);

use App\Http\Request;
use App\Kernel;

/**
 * Front controller. Serve de router script ao servidor embutido do PHP:
 *
 *   php -S localhost:8080 -t public public/index.php
 */
ini_set('display_errors', '0');

require __DIR__ . '/../vendor/autoload.php';

// Rede de segurança para falhas anteriores ao Kernel (ex.: erro de carregamento):
// o cliente recebe sempre JSON válido, nunca um ecrã de erro com stack trace.
set_exception_handler(static function (Throwable $exception): void {
    error_log(sprintf(
        '[calculator-api] erro fatal: %s: %s',
        $exception::class,
        $exception->getMessage(),
    ));

    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json');
    }

    echo '{"error":{"code":"INTERNAL_ERROR","message":"Erro interno do servidor."}}';
});

Kernel::create()->handle(Request::fromGlobals())->send();
