<?php

declare(strict_types=1);

namespace Tests\Unit\Http;

use App\Http\ErrorCode;
use App\Http\Response;
use PHPUnit\Framework\TestCase;

final class ResponseTest extends TestCase
{
    public function testJsonSetsStatusContentTypeAndBody(): void
    {
        $response = Response::json(['result' => 2.5]);

        self::assertSame(200, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));
        self::assertSame('application/json', $response->header('content-type'));
        self::assertSame('{"result":2.5}', $response->body());
    }

    public function testJsonSerializesIntegersAndDecimalsAsNumbers(): void
    {
        self::assertSame('{"result":5}', Response::json(['result' => 5])->body());
        self::assertSame('{"result":-7.5}', Response::json(['result' => -7.5])->body());
        self::assertSame('{"result":0.30000000000000004}', Response::json(['result' => 0.1 + 0.2])->body());
    }

    public function testErrorBuildsStandardEnvelope(): void
    {
        $response = Response::error(ErrorCode::ValidationError, 'Campo obrigatório em falta: b.', 400);

        self::assertSame(400, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));
        self::assertSame(
            [
                'error' => [
                    'code' => 'VALIDATION_ERROR',
                    'message' => 'Campo obrigatório em falta: b.',
                ],
            ],
            json_decode($response->body(), true),
        );
    }

    public function testContentTypeCannotBeOverriddenByCallerHeaders(): void
    {
        $response = Response::json(['status' => 'ok'], 200, ['content-type' => 'text/html']);

        self::assertSame('application/json', $response->header('Content-Type'));
        self::assertSame(['Content-Type' => 'application/json'], $response->headers());
    }

    public function testExtraHeadersArePreserved(): void
    {
        $response = Response::error(
            ErrorCode::MethodNotAllowed,
            'Método não permitido para esta rota.',
            405,
            ['Allow' => 'GET'],
        );

        self::assertSame('GET', $response->header('Allow'));
        self::assertSame('application/json', $response->header('Content-Type'));
    }

    public function testUnencodablePayloadFallsBackToInternalErrorJson(): void
    {
        $response = Response::json(['result' => "\xB1\x31"]);

        self::assertSame(500, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));

        $payload = json_decode($response->body(), true);

        self::assertIsArray($payload);
        self::assertSame('INTERNAL_ERROR', $payload['error']['code']);
        self::assertIsString($payload['error']['message']);
    }
}
