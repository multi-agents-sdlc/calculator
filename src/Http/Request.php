<?php

declare(strict_types=1);

namespace Calculator\Http;

/**
 * Pedido HTTP mínimo e independente de framework.
 *
 * Construído a partir dos superglobais em {@see self::fromGlobals()} e
 * instanciado diretamente nos testes, o que permite testar os endpoints sem
 * servidor nem I/O.
 */
final class Request
{
    /**
     * @param array<string, string> $headers nomes em qualquer capitalização
     */
    public function __construct(
        private readonly string $method,
        private readonly string $path,
        private readonly array $headers = [],
        private readonly string $body = ''
    ) {
    }

    public static function fromGlobals(): self
    {
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $rawPath = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
        $body = file_get_contents('php://input');

        return new self(
            $method,
            is_string($rawPath) && $rawPath !== '' ? $rawPath : '/',
            self::collectHeaders(),
            is_string($body) ? $body : ''
        );
    }

    /**
     * @return array<string, string>
     */
    private static function collectHeaders(): array
    {
        $headers = [];

        foreach ($_SERVER as $key => $value) {
            if (!is_string($value)) {
                continue;
            }

            if (str_starts_with($key, 'HTTP_')) {
                $name = strtolower(str_replace('_', '-', substr($key, 5)));
                $headers[$name] = $value;
            } elseif ($key === 'CONTENT_TYPE' || $key === 'CONTENT_LENGTH') {
                $headers[strtolower(str_replace('_', '-', $key))] = $value;
            }
        }

        return $headers;
    }

    public function method(): string
    {
        return $this->method;
    }

    /**
     * Caminho normalizado: sem query string, sem barra final e sempre com `/`
     * inicial.
     */
    public function path(): string
    {
        $normalized = trim(parse_url($this->path, PHP_URL_PATH) ?: '/', '/');

        return $normalized === '' ? '/' : '/' . $normalized;
    }

    public function header(string $name): ?string
    {
        foreach ($this->headers as $headerName => $value) {
            if (strcasecmp($headerName, $name) === 0) {
                return $value;
            }
        }

        return null;
    }

    public function body(): string
    {
        return $this->body;
    }
}
