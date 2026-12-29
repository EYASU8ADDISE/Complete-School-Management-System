<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExamSchedule;
use Illuminate\Http\Request;

class ExamScheduleController extends Controller
{
    public function index()
    {
        $schedules = ExamSchedule::with('subject')
            ->orderBy('exam_date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get();

        return response()->json(['data' => $schedules]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'subject_id' => 'required|exists:subjects,id',
            'exam_title' => 'required|string|max:255',
            'exam_date'  => 'required|date',
            'start_time' => 'required',
            'end_time'   => 'required|after:start_time',
            'room'       => 'required|string|max:100',
        ]);

        // የክፍል እና የሰዓት ግጭት ማጣራት
        $conflict = ExamSchedule::where('exam_date', $validated['exam_date'])
            ->where('room', $validated['room'])
            ->where(function ($query) use ($validated) {
                $query->where('start_time', '<', $validated['end_time'])
                      ->where('end_time', '>', $validated['start_time']);
            })
            ->exists();

        if ($conflict) {
            return response()->json([
                'message' => 'Conflict detected: This room is already booked for another exam during the selected date and time.',
            ], 422);
        }

        $schedule = ExamSchedule::create($validated);

        return response()->json([
            'message' => 'Exam schedule created successfully!',
            'data'    => $schedule->load('subject'),
        ], 201);
    }

    public function destroy($id)
    {
        $schedule = ExamSchedule::findOrFail($id);
        $schedule->delete();

        return response()->json([
            'message' => 'Exam schedule deleted successfully.',
        ]);
    }
}
