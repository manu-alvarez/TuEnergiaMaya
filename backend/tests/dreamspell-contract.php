<?php
require __DIR__ . '/../app/Services/DreamspellCalendar.php';
use App\Services\DreamspellCalendar;
$fixtures = [
    '1987-07-26'=>34, '1987-10-07'=>107, '2026-01-22'=>44,
    '2024-02-28'=>131, '2024-02-29'=>0, '2024-03-01'=>132,
    '2026-12-29'=>125, '2026-07-26'=>229, '2027-07-26'=>74,
    '2000-02-29'=>0, '2400-02-29'=>0, '1910-01-01'=>63,
];
foreach ($fixtures as $date => $expected) {
    $actual = DreamspellCalendar::kin($date);
    if ($actual !== $expected) throw new RuntimeException("$date: $actual != $expected");
}
foreach (['2026-02-31','1900-02-29','2100-02-29','2026-13-01'] as $date) {
    try { DreamspellCalendar::kin($date); throw new RuntimeException("Invalid date accepted: $date"); }
    catch (InvalidArgumentException $e) { /* expected */ }
}
echo "16 calendar contract fixtures passed\n";
