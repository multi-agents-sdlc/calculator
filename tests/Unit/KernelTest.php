<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use App\Kernel;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class KernelTest extends TestCase
{
    public function testHealthEndpointReturnsOkJson(): void
    {
        $response = Kernel::create()->handle(Request::create('GET', '/api/health'));

        self::assertSame(200, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));
        self::assertSame('{"status":"ok"}', $response->body());
    }

    public function testHealthEndpointIgnoresQueryString(): void
    {
        $response = Kernel::create()->handle(Request::create('GET', '/api/health?verbose=1'));

        self::assertSame(200, $response->status());
        self::assertSame('{"status":"ok"}', $response->body());
    }

    public function testUnknownRouteReturns404EnvelopeWithoutInternals(): void
    {
        $response = Kernel::create()->handle(
            Request::create('POST', '/api/pow', ['Content-Type' => 'application/json'], '{"a":2,"b":3}'),
        );

        self::assertSame(404, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));

        $payload = json_decode($response->body(), true);

        self::assertIsArray($payload);
        self::assertSame(['error'], array_keys($payload));
        self::assertSame(['code', 'message'], array_keys($payload['error']));
        self::assertSame('NOT_FOUND', $payload['error']['code']);
        self::assertIsString($payload['error']['message']);

        // Sem stack traces nem caminhos de ficheiros no corpo da resposta.
        self::assertStringNotContainsString('.php', $response->body());
        self::assertStringNotContainsString('#0 ', $response->body());
        self::assertStringNotContainsString('App\\', $response->body());
    }

    public function testKnownPathWithWrongMethodReturns405EnvelopeAndAllowHeader(): void
    {
        $response = Kernel::create()->handle(Request::create('POST', '/api/health'));

        self::assertSame(405, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));
        self::assertSame('GET', $response->header('Allow'));

        $payload = json_decode($response->body(), true);

        self::assertIsArray($payload);
        self::assertSame('METHOD_NOT_ALLOWED', $payload['error']['code']);
    }

    public function testUnexpectedHandlerFailureReturns500EnvelopeWithoutLeakingDetails(): void
    {
        $router = new Router();
        $router->get('/api/boom', static function (Request $request): Response {
            throw new RuntimeException('detalhe interno sensivel em /srv/app/segredo.php:42');
        });

        $response = (new Kernel($router))->handle(Request::create('GET', '/api/boom'));

        self::assertSame(500, $response->status());
        self::assertSame('application/json', $response->header('Content-Type'));

        $payload = json_decode($response->body(), true);

        self::assertIsArray($payload);
        self::assertSame('INTERNAL_ERROR', $payload['error']['code']);
        self::assertStringNotContainsString('detalhe interno', $response->body());
        self::assertStringNotContainsString('segredo.php', $response->body());
    }
}
