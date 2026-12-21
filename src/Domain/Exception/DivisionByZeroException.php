<?php

declare(strict_types=1);

namespace App\Domain\Exception;

use DomainException;

/**
 * Violacao da invariante da divisao: o divisor nao pode ser zero.
 */
final class DivisionByZeroException extends DomainException
{
}
