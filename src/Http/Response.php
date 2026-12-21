<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Resposta HTTP sempre serializada em JSON.
 *
 * O Content-Type e fixado em "application/json" para garantir que qualquer
 * consumidor recebe um Content-Type previsivel, independentemente de o corpo
 * representar sucesso ou erro.
 */
final class Response
{
    public const CONTENT_TYPE = 'application/json';

    private const JSON_FLAGS = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES;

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
        $body = json_encode($payload, self::JSON_FLAGS);

        if ($body === false) {
            // Nunca devolvemos um corpo vazio ou invalido: o contrato exige
            // sempre JSON valido, mesmo em caso de falha de serializacao.
            return new self(
                500,
                $headers + ['Content-Type' => self::CONTENT_TYPE],
                '{"error":{"code":"serialization_error","message":"Falha ao serializar a resposta JSON."}}',
            );
        }

        return new self($status, $headers + ['Content-Type' => self::CONTENT_TYPE], $body);
    }

    public function status(): int
    {
        return $this->status;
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

    /**
     * @return array<string, string>
     */
    public function headers(): array
    {
        return $this->headers;
    }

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
}
