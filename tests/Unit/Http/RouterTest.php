<?php

declare(strict_types=1);

namespace Tests\Unit\Http;

use App\Http\ApiException;
use App\Http\ErrorCode;
use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use PHPUnit\Framework\TestCase;

final class RouterTest extends TestCase
{
    public function testDispatchesRegisteredRoute(): void
    {
        $router = new Router();
        $router->get('/api/health', static fn (Request $request): Response => Response::json(['status' => 'ok']));

        $response = $router->dispatch(Request::create('GET', '/api/health'));

        self::assertSame(200, $response->status());
        self::assertSame('{"status":"ok"}', $response->body());
    }

    public function testHandlerReceivesTheOriginalRequest(): void
    {
        $router = new Router();
        $router->post(
            '/api/add',
            static fn (Request $request): Response => Response::json(['echo' => $request->body()]),
        );

        $response = $router->dispatch(
            Request::create('POST', '/api/add', ['Content-Type' => 'application/json'], '{"a":2,"b":3}'),
        );

        self::assertSame('{"echo":"{\"a\":2,\"b\":3}"}', $response->body());
    }

    public function testRegisteredAndRequestedPathsAreNormalized(): void
    {
        $router = new Router();
        $router->post('/api/multiply/', static fn (Request $request): Response => Response::json(['ok' => true]));

        $response = $router->dispatch(Request::create('post', 'api/multiply?debug=1'));

        self::assertSame(200, $response->status());
        self::assertSame('{"ok":true}', $response->body());
    }

    public function testUnknownPathThrowsNotFound(): void
    {
        $router = new Router();

        try {
            $router->dispatch(Request::create('POST', '/api/pow'));
            self::fail('Era esperada uma ApiException 404.');
        } catch (ApiException $exception) {
            self::assertSame(ErrorCode::NotFound, $exception->errorCode);
            self::assertSame(404, $exception->status);
            self::assertSame([], $exception->headers);
        }
    }

    public function testKnownPathWithUnsupportedMethodThrowsMethodNotAllowed(): void
    {
        $router = new Router();
        $router->get('/api/health', static fn (Request $request): Response => Response::json(['status' => 'ok']));

        try {
            $router->dispatch(Request::create('POST', '/api/health'));
            self::fail('Era esperada uma ApiException 405.');
        } catch (ApiException $exception) {
            self::assertSame(ErrorCode::MethodNotAllowed, $exception->errorCode);
            self::assertSame(405, $exception->status);
            self::assertSame('GET', $exception->headers['Allow']);
        }
    }
}
