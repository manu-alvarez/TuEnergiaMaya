<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kin;
use App\Services\DreamspellCalendar;
use Illuminate\Http\Request;
use InvalidArgumentException;

class KinController extends Controller
{
    public function index()
    {
        return Kin::all();
    }

    public function show($kin_number)
    {
        return Kin::where('kin_number', $kin_number)->firstOrFail();
    }

    public function today(Request $request)
    {
        $request->validate(['timezone' => 'nullable|timezone']);
        $timezone = $request->query('timezone') ?? config('app.timezone', 'UTC');
        return $this->byDate(now($timezone)->toDateString());
    }

    public function byDate(string $date)
    {
        try {
            $kinNumber = DreamspellCalendar::kin($date);
        } catch (InvalidArgumentException $exception) {
            return response()->json(['error' => $exception->getMessage()], 422);
        }

        return response()->json([
            'date' => $date,
            'kin_number' => $kinNumber,
            'kin' => $kinNumber === 0 ? null : Kin::where('kin_number', $kinNumber)->first(),
            'outside_count' => $kinNumber === 0,
        ]);
    }
}
