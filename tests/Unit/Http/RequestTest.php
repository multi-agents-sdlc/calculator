<?php

declare(strict_types=1);

namespace Tests\Unit\Http;

use App\Http\Request;
use PHPUnit\Framework\TestCase;

final class RequestTest extends TestCase
{
    public function testCreateNormalizesMethodPathAndHeaders(): void
    {
        $request = Request::create(
            'post',
            '/api/divide/?debug=1#frag',
            ['Content-Type' => 'application/json'],
            '{"a":10,"b":4}',
        );

        self::assertSame('POST', $request->method());
        self::assertSame('/api/divide', $request->path());
        self::assertSame('{"a":10,"b":4}', $request->body());
        self::assertSame('application/json', $request->header('content-type'));
        self::assertSame('application/json', $request->header('Content-Type'));
    }

    public function testHeaderLookupIsCaseInsensitiveAndMissingHeaderIsNull(): void
    {
        $request = Request::create('GET', '/api/health', ['X-Custom' => 'value']);

        self::assertSame('value', $request->header('x-custom'));
        self::assertSame('value', $request->header('X-CUSTOM'));
        self::assertNull($request->header('x-inexistente'));
    }

    /**
     * @dataProvider caminhosNormalizados
     */
    public function testNormalizePathProducesCanonicalPath(string $uri, string $expected): void
    {
        self::assertSame($expected, Request::normalizePath($uri));
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function caminhosNormalizados(): array
    {
        return [
            'vazio' => ['', '/'],
            'raiz' => ['/', '/'],
            'sem barra inicial' => ['api/health', '/api/health'],
            'com barra final' => ['/api/health/', '/api/health'],
            'com query string' => ['/api/health?verbose=1', '/api/health'],
            'com multiplas barras finais' => ['/api/health//', '/api/health'],
        ];
    }

    public function testFromGlobalsReadsMethodPathAndHeaders(): void
    {
        $server = $_SERVER;

        try {
            $_SERVER['REQUEST_METHOD'] = 'post';
            $_SERVER['REQUEST_URI'] = '/api/add?debug=1';
            $_SERVER['HTTP_CONTENT_TYPE'] = 'application/json';
            $_SERVER['CONTENT_TYPE'] = 'application/json';

            $request = Request::fromGlobals();
        } finally {
            $_SERVER = $server;
        }

        self::assertSame('POST', $request->method());
        self::assertSame('/api/add', $request->path());
        self::assertSame('application/json', $request->header('Content-Type'));
    }
}
