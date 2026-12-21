<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Pedido HTTP de entrada, independente do SAPI para poder ser construído em
 * testes sem servidor real (ver Request::create()).
 */
final class Request
{
    /**
     * @param array<string, string> $headers cabeçalhos indexados por nome em minúsculas
     */
    private function __construct(
        private readonly string $method,
        private readonly string $path,
        private readonly array $headers,
        private readonly string $body,
    ) {
    }

    /**
     * Constrói o pedido a partir das variáveis globais do PHP.
     */
    public static function fromGlobals(): self
    {
        $headers = [];

        foreach ($_SERVER as $key => $value) {
            if (!is_string($key) || !is_string($value) || !str_starts_with($key, 'HTTP_')) {
                continue;
            }

            $headers[str_replace('_', '-', strtolower(substr($key, 5)))] = $value;
        }

        $contentType = $_SERVER['CONTENT_TYPE'] ?? null;
        if (is_string($contentType)) {
            $headers['content-type'] = $contentType;
        }

        $rawBody = file_get_contents('php://input');

        return self::create(
            is_string($_SERVER['REQUEST_METHOD'] ?? null) ? $_SERVER['REQUEST_METHOD'] : 'GET',
            is_string($_SERVER['REQUEST_URI'] ?? null) ? $_SERVER['REQUEST_URI'] : '/',
            $headers,
            is_string($rawBody) ? $rawBody : '',
        );
    }

    /**
     * @param array<string, string> $headers
     */
    public static function create(string $method, string $uri, array $headers = [], string $body = ''): self
    {
        $normalizedHeaders = [];
        foreach ($headers as $name => $value) {
            $normalizedHeaders[strtolower((string) $name)] = $value;
        }

        return new self(strtoupper($method), self::normalizePath($uri), $normalizedHeaders, $body);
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
        return $this->headers[strtolower($name)] ?? null;
    }

    /**
     * @return array<string, string>
     */
    public function headers(): array
    {
        return $this->headers;
    }

    /**
     * Normaliza um URI ou um padrão de rota para um caminho canónico:
     * descarta query string e fragmento, garante barra inicial e remove barras finais.
     */
    public static function normalizePath(string $uri): string
    {
        $path = parse_url($uri, PHP_URL_PATH);

        if (!is_string($path) || $path === '') {
            return '/';
        }

        $trimmed = trim($path, '/');

        return $trimmed === '' ? '/' : '/' . $trimmed;
    }
}
