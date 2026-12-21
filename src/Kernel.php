<?php

declare(strict_types=1);

namespace App;

use App\Controller\HealthController;
use App\Http\ApiException;
use App\Http\ErrorCode;
use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use Throwable;

/**
 * Ponto de entrada da aplicação: compõe as rotas e garante que qualquer
 * resposta, incluindo falhas inesperadas, sai como JSON válido e sem detalhes
 * internos (stack traces, caminhos de ficheiros, credenciais).
 */
final class Kernel
{
    public function __construct(private readonly Router $router)
    {
    }

    /**
     * Composição das rotas do contrato (ver openapi.yaml).
     *
     * As rotas POST /api/add, /api/subtract, /api/multiply e /api/divide são
     * registadas nas subtasks de implementação dos handlers; até lá respondem
     * 404 NOT_FOUND como qualquer rota não registada.
     */
    public static function create(): self
    {
        $router = new Router();
        $router->get('/api/health', new HealthController());

        return new self($router);
    }

    public function handle(Request $request): Response
    {
        try {
            return $this->router->dispatch($request);
        } catch (ApiException $exception) {
            return Response::error(
                $exception->errorCode,
                $exception->getMessage(),
                $exception->status,
                $exception->headers,
            );
        } catch (Throwable $exception) {
            // O detalhe fica apenas no log do servidor; o cliente recebe uma
            // mensagem genérica e estável.
            error_log(sprintf(
                '[calculator-api] erro nao tratado: %s: %s',
                $exception::class,
                $exception->getMessage(),
            ));

            return Response::error(ErrorCode::InternalError, 'Erro interno do servidor.', 500);
        }
    }
}
