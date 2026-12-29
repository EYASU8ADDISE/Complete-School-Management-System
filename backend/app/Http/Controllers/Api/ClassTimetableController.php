<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClassTimetableController extends Controller
{
    public function index()
    {
        $timetables = DB::table('timetables')
            ->join('teacher_assignments', 'timetables.assignment_id', '=', 'teacher_assignments.id')
            ->join('subjects', 'teacher_assignments.subject_id', '=', 'subjects.id')
            ->join('staff', 'teacher_assignments.staff_id', '=', 'staff.id')
            ->join('sections', 'teacher_assignments.section_id', '=', 'sections.id')
            ->where('timetables.schedule_type', 'class')
            ->select(
                'timetables.id',
                'timetables.day_of_week',
                'timetables.period_no',
                'timetables.start_time',
                'timetables.end_time',
                'timetables.room',
                'subjects.name as subject_name',
                'subjects.code as subject_code',
                'staff.full_name as teacher_name',
                'sections.grade_level',
                'sections.name as section_name'
            )
            ->orderByRaw("FIELD(timetables.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')")
            ->orderBy('timetables.period_no')
            ->get();

        $assignments = DB::table('teacher_assignments')
            ->join('subjects', 'teacher_assignments.subject_id', '=', 'subjects.id')
            ->join('staff', 'teacher_assignments.staff_id', '=', 'staff.id')
            ->join('sections', 'teacher_assignments.section_id', '=', 'sections.id')
            ->select(
                'teacher_assignments.id',
                'subjects.name as subject_name',
                'subjects.code as subject_code',
                'staff.full_name as teacher_name',
                'sections.grade_level',
                'sections.name as section_name'
            )
            ->get();

        return response()->json([
            'timetables' => $timetables,
            'assignments' => $assignments,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'assignment_id' => 'required|integer|exists:teacher_assignments,id',
            'day_of_week' => 'required|in:Monday,Tuesday,Wednesday,Thursday,Friday',
            'period_no' => 'required|integer|min:1|max:8',
            'start_time' => 'required',
            'end_time' => 'required',
            'room' => 'required|string|max:50',
        ]);

        $conflict = DB::table('timetables')
            ->where('schedule_type', 'class')
            ->where('day_of_week', $validated['day_of_week'])
            ->where('period_no', $validated['period_no'])
            ->where(function ($query) use ($validated) {
                $query->where('assignment_id', $validated['assignment_id'])
                      ->orWhere('room', $validated['room']);
            })
            ->exists();

        if ($conflict) {
            return response()->json([
                'message' => 'Conflict detected: This class or room is already scheduled for that day and period!'
            ], 422);
        }

        $id = DB::table('timetables')->insertGetId([
            'assignment_id' => $validated['assignment_id'],
            'schedule_type' => 'class',
            'day_of_week' => $validated['day_of_week'],
            'period_no' => $validated['period_no'],
            'start_time' => $validated['start_time'],
            'end_time' => $validated['end_time'],
            'room' => $validated['room'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'message' => 'Class schedule added to timetable successfully!',
            'id' => $id,
        ], 201);
    }

    public function destroy($id)
    {
        DB::table('timetables')->where('id', $id)->delete();
        return response()->json(['message' => 'Timetable slot removed successfully!']);
    }
}
