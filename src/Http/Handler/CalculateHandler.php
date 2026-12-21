<?php

declare(strict_types=1);

namespace App\Http\Handler;

use App\Application\CalculationService;
use App\Domain\Exception\DivisionByZeroException;
use App\Domain\Operation;
use App\Http\ApiError;
use App\Http\Request;
use App\Http\RequestHandler;
use App\Http\Response;
use JsonException;
use stdClass;

/**
 * POST /api/v1/{add,subtract,multiply,divide}
 *
 * Responsabilidades desta fronteira:
 *  - validar o formato do corpo (JSON objeto) -> 400;
 *  - validar os operandos "a" e "b" (obrigatorios, numericos) -> 422;
 *  - traduzir a invariante de dominio (divisao por zero) -> 400;
 *  - serializar o resultado como {"result": <numero>}.
 */
final class CalculateHandler implements RequestHandler
{
    private const REQUIRED_FIELDS = ['a', 'b'];

    public function __construct(
        private readonly Operation $operation,
        private readonly CalculationService $service,
    ) {
    }

    public function handle(Request $request): Response
    {
        try {
            $decoded = json_decode($request->body(), false, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return ApiError::response(400, 'invalid_json', 'O corpo da requisicao nao e um JSON valido.');
        }

        if (!$decoded instanceof stdClass) {
            return ApiError::response(400, 'invalid_json', 'O corpo da requisicao deve ser um objeto JSON.');
        }

        $payload = get_object_vars($decoded);
        $errors = $this->validate($payload);

        if ($errors !== []) {
            $field = (string) array_key_first($errors);

            return ApiError::response(
                422,
                'invalid_operand',
                $errors[$field],
                ['field' => $field, 'errors' => $errors],
            );
        }

        $a = $payload['a'];
        $b = $payload['b'];

        try {
            $result = $this->service->calculate($this->operation, $a, $b);
        } catch (DivisionByZeroException) {
            return ApiError::response(400, 'division_by_zero', 'Divisao por zero nao e permitida.');
        }

        return Response::json(['result' => $result]);
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array<string, string> mensagens de erro indexadas pelo campo
     */
    private function validate(array $payload): array
    {
        $errors = [];

        foreach (self::REQUIRED_FIELDS as $field) {
            if (!array_key_exists($field, $payload)) {
                $errors[$field] = sprintf("O campo '%s' e obrigatorio e deve ser numerico.", $field);
                continue;
            }

            $value = $payload[$field];

            if ($value === null) {
                $errors[$field] = sprintf("O campo '%s' nao pode ser nulo e deve ser numerico.", $field);
                continue;
            }

            if (!is_int($value) && !is_float($value)) {
                $errors[$field] = sprintf("O campo '%s' deve ser um numero.", $field);
            }
        }

        return $errors;
    }
}
