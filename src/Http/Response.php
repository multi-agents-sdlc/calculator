<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Resposta HTTP cujo corpo é sempre JSON válido e cujo Content-Type é sempre
 * application/json, tanto em sucesso como em erro (requisito do contrato).
 */
final class Response
{
    public const CONTENT_TYPE_JSON = 'application/json';

    private const SERIALIZATION_ERROR_BODY =
        '{"error":{"code":"INTERNAL_ERROR","message":"Falha ao serializar a resposta."}}';

    /**
     * @param array<string, string> $headers
     */
    private function __construct(
        private readonly int $status,
        private readonly array $headers,
        private readonly string $body,
    ) {
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $headers
     */
    public static function json(array $payload, int $status = 200, array $headers = []): self
    {
        $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        if (!is_string($body)) {
            // json_encode falha (ex.: UTF-8 inválido ou INF/NAN): o cliente tem de
            // receber na mesma JSON válido, nunca um corpo vazio ou parcial.
            $body = self::SERIALIZATION_ERROR_BODY;
            $status = 500;
        }

        return new self($status, self::withJsonContentType($headers), $body);
    }

    /**
     * Envelope de erro padronizado: {"error": {"code": ..., "message": ...}}.
     *
     * @param array<string, string> $headers
     */
    public static function error(ErrorCode $code, string $message, int $status, array $headers = []): self
    {
        return self::json(
            ['error' => ['code' => $code->value, 'message' => $message]],
            $status,
            $headers,
        );
    }

    public function status(): int
    {
        return $this->status;
    }

    public function body(): string
    {
        return $this->body;
    }

    /**
     * @return array<string, string>
     */
    public function headers(): array
    {
        return $this->headers;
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

    /**
     * Emite a resposta no SAPI ativo.
     */
    public function send(): void
    {
        if (!headers_sent()) {
            http_response_code($this->status);

            foreach ($this->headers as $name => $value) {
                header($name . ': ' . $value);
            }
        }

        echo $this->body;
    }

    /**
     * @param array<string, string> $headers
     * @return array<string, string>
     */
    private static function withJsonContentType(array $headers): array
    {
        $filtered = [];

        foreach ($headers as $name => $value) {
            if (strcasecmp((string) $name, 'Content-Type') === 0) {
                continue;
            }

            $filtered[$name] = $value;
        }

        return ['Content-Type' => self::CONTENT_TYPE_JSON] + $filtered;
    }
}
