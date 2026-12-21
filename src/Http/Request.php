<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Representa a requisicao HTTP de entrada.
 *
 * A construcao a partir dos superglobais ($_SERVER, php://input) esta isolada
 * em fromGlobals() de modo a que o resto da aplicacao possa ser testado sem
 * depender de um servidor HTTP real.
 */
final class Request
{
    /**
     * @param array<string, string> $headers
     */
    private function __construct(
        private readonly string $method,
        private readonly string $path,
        private readonly string $body,
        private readonly array $headers = [],
    ) {
    }

    /**
     * @param array<string, string> $headers
     */
    public static function create(string $method, string $path, string $body = '', array $headers = []): self
    {
        return new self(
            strtoupper(trim($method)),
            self::normalizePath($path),
            $body,
            $headers,
        );
    }

    public static function fromGlobals(): self
    {
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $rawBody = file_get_contents('php://input');

        return self::create(
            is_string($method) && $method !== '' ? $method : 'GET',
            is_string($uri) && $uri !== '' ? $uri : '/',
            is_string($rawBody) ? $rawBody : '',
        );
    }

    /**
     * Remove a query string e barras redundantes, mantendo o caminho sensivel
     * a maiusculas/minusculas (como e habitual em rotas HTTP).
     */
    private static function normalizePath(string $path): string
    {
        $pathOnly = parse_url($path, PHP_URL_PATH);

        if (!is_string($pathOnly) || $pathOnly === '') {
            $pathOnly = '/';
        }

        $trimmed = trim($pathOnly, '/');

        return $trimmed === '' ? '/' : '/' . $trimmed;
    }

    public function method(): string
    {
        return $this->method;
    }

    public function path(): string
    {
        return $this->path;
    }

    public function body(): string
    {
        return $this->body;
    }

    public function header(string $name): ?string
    {
        foreach ($this->headers as $key => $value) {
            if (strcasecmp($key, $name) === 0) {
                return $value;
            }
        }

        return null;
    }
}
