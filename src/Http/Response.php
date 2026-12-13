<?php

declare(strict_types=1);

namespace Calculator\Http;

/**
 * Resposta HTTP imutável.
 *
 * O corpo é serializado em JSON na fronteira (`body()`/`send()`), garantindo
 * `Content-Type: application/json; charset=utf-8` em todas as respostas.
 */
final class Response
{
    private const JSON_FLAGS = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

    /**
     * @param array<string, mixed>|null $payload
     * @param array<string, string>     $headers
     */
    private function __construct(
        private readonly int $status,
        private readonly ?array $payload,
        private readonly array $headers
    ) {
    }

    /**
     * @param array<string, mixed>  $payload
     * @param array<string, string> $headers
     */
    public static function json(int $status, array $payload, array $headers = []): self
    {
        return new self(
            $status,
            $payload,
            $headers + ['Content-Type' => 'application/json; charset=utf-8']
        );
    }

    public function status(): int
    {
        return $this->status;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function payload(): ?array
    {
        return $this->payload;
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
        foreach ($this->headers as $headerName => $value) {
            if (strcasecmp($headerName, $name) === 0) {
                return $value;
            }
        }

        return null;
    }

    public function body(): string
    {
        if ($this->payload === null) {
            return '';
        }

        return (string) json_encode($this->payload, self::JSON_FLAGS);
    }

    /**
     * Emite a resposta no SAPI atual (front controller).
     */
    public function send(): void
    {
        http_response_code($this->status);

        foreach ($this->headers as $name => $value) {
            header($name . ': ' . $value);
        }

        echo $this->body();
    }
}
