<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    public function getStudents(Request $request)
    {
        $sectionId = $request->query('section_id', 1);
        $students = DB::table('students')
            ->where('section_id', $sectionId)
            ->select('id', 'admission_no', 'full_name')
            ->get();

        return response()->json([
            'section' => 'Grade 10A',
            'students' => $students
        ]);
    }

    public function storeAttendance(Request $request)
    {
        $validated = $request->validate([
            'date' => 'required|date',
            'records' => 'required|array',
            'records.*.student_id' => 'required|integer',
            'records.*.status' => 'required|in:present,absent,late,excused',
        ]);

        foreach ($validated['records'] as $record) {
            DB::table('attendances')->updateOrInsert(
                [
                    'student_id' => $record['student_id'],
                    'date' => $validated['date'],
                ],
                [
                    'section_id' => 1,
                    'staff_id' => 1,
                    'status' => $record['status'],
                    'remark' => $record['remark'] ?? null,
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }

        return response()->json(['message' => 'Attendance saved successfully!']);
    }
}
