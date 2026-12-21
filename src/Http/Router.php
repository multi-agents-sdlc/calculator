<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Router minimo: mapeia (metodo, caminho) para um handler.
 *
 * Rotas nao registadas (incluindo operacoes nao suportadas e metodos errados
 * sobre rotas existentes) devolvem HTTP 404 com corpo JSON de erro, conforme o
 * contrato da API.
 */
final class Router
{
    /**
     * @var array<string, array<string, RequestHandler>>
     */
    private array $routes = [];

    public function add(string $method, string $path, RequestHandler $handler): void
    {
        $normalizedPath = '/' . trim($path, '/');

        $this->routes[strtoupper(trim($method))][$normalizedPath === '/' ? '/' : $normalizedPath] = $handler;
    }

    public function dispatch(Request $request): Response
    {
        $handler = $this->routes[$request->method()][$request->path()] ?? null;

        if ($handler === null) {
            return ApiError::response(
                404,
                'route_not_found',
                sprintf('Rota nao encontrada: %s %s.', $request->method(), $request->path()),
            );
        }

        return $handler->handle($request);
    }
}
