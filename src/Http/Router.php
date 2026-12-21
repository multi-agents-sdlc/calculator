<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Roteador HTTP mínimo: corresponde método + caminho exato a um handler.
 *
 * A correspondência é exata (sem parâmetros de rota) porque o contrato só expõe
 * endpoints fixos; qualquer caminho não registado resulta num 404 padronizado.
 */
final class Router
{
    /** @var array<string, array<string, callable(Request): Response>> */
    private array $routes = [];

    public function get(string $path, callable $handler): self
    {
        return $this->add('GET', $path, $handler);
    }

    public function post(string $path, callable $handler): self
    {
        return $this->add('POST', $path, $handler);
    }

    /**
     * @param callable(Request): Response $handler
     */
    public function add(string $method, string $path, callable $handler): self
    {
        $this->routes[Request::normalizePath($path)][strtoupper($method)] = $handler;

        return $this;
    }

    /**
     * @throws ApiException 404 (NOT_FOUND) quando o caminho não está registado;
     *                      405 (METHOD_NOT_ALLOWED) quando o caminho existe mas o
     *                      método não é suportado.
     */
    public function dispatch(Request $request): Response
    {
        $path = $request->path();

        if (!isset($this->routes[$path])) {
            throw ApiException::notFound();
        }

        $handlers = $this->routes[$path];
        $method = $request->method();

        if (!isset($handlers[$method])) {
            $allowed = array_keys($handlers);
            sort($allowed);

            throw ApiException::methodNotAllowed($allowed);
        }

        $handler = $handlers[$method];

        return $handler($request);
    }
}
