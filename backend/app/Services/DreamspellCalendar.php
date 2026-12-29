<?php

namespace App\Services;

use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;

/** Civil Dreamspell contract, independent of server timezone and DST. */
final class DreamspellCalendar
{
    private static function civil(string $iso): DateTimeImmutable
    {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $iso) || (int) substr($iso, 0, 4) < 1900) {
            throw new InvalidArgumentException('Fecha civil no válida.');
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $iso, new DateTimeZone('UTC'));
        if (!$date || $date->format('Y-m-d') !== $iso) {
            throw new InvalidArgumentException('Fecha civil no válida.');
        }
        return $date;
    }

    private static function serial(DateTimeImmutable $day): int
    {
        $year = (int) $day->format('Y');
        $prior = $year - 1;
        $omitted = intdiv($prior, 4) - intdiv($prior, 100) + intdiv($prior, 400);
        if ($day->format('L') === '1' && (int) $day->format('n') > 2) {
            $omitted++;
        }
        return intdiv($day->getTimestamp(), 86400) - $omitted;
    }

    public static function kin(string $iso): int
    {
        $date = self::civil($iso);
        if ($date->format('m-d') === '02-29') {
            return 0; // 0.0 Hunab Ku: no seal or tone.
        }
        $delta = self::serial($date) - self::serial(self::civil('1987-07-26'));
        return ((33 + $delta) % 260 + 260) % 260 + 1;
    }
}
