<?php

declare(strict_types=1);

namespace Calculator\Http;

/**
 * Router de tabela: mapeia método + path exato para um handler.
 *
 * Sem parâmetros de rota nesta versão; a estrutura permite evoluir para rotas
 * com padrões sem alterar os handlers.
 */
final class Router
{
    /**
     * @var array<string, array<string, callable(Request): Response>>
     */
    private array $routes = [];

    /**
     * @param callable(Request): Response $handler
     */
    public function get(string $path, callable $handler): void
    {
        $this->add('GET', $path, $handler);
    }

    /**
     * @param callable(Request): Response $handler
     */
    public function post(string $path, callable $handler): void
    {
        $this->add('POST', $path, $handler);
    }

    /**
     * @param callable(Request): Response $handler
     */
    private function add(string $method, string $path, callable $handler): void
    {
        $this->routes[$path][strtoupper($method)] = $handler;
    }

    /**
     * @return Response|null `null` quando nenhuma rota corresponde ao pedido
     */
    public function dispatch(Request $request): ?Response
    {
        $handler = $this->routes[$request->path()][$request->method()] ?? null;

        return $handler === null ? null : $handler($request);
    }

    /**
     * @return list<string> métodos suportados no path (vazio se o path não existe)
     */
    public function allowedMethods(string $path): array
    {
        return array_keys($this->routes[$path] ?? []);
    }
}
