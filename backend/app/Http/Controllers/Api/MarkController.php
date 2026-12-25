<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MarkController extends Controller
{
    /**
     * Get all teacher assignments with related details.
     */
    public function getAssignments()
    {
        $assignments = DB::table('teacher_assignments as ta')
            ->join('staff as s', 's.id', '=', 'ta.staff_id')
            ->join('subjects as sub', 'sub.id', '=', 'ta.subject_id')
            ->join('sections as sec', 'sec.id', '=', 'ta.section_id')
            ->join('terms as t', 't.id', '=', 'ta.term_id')
            ->join('academic_years as ay', 'ay.id', '=', 't.academic_year_id')
            ->select(
                'ta.id as assignment_id',
                's.full_name as teacher_name',
                'sub.name as subject_name',
                'sub.code as subject_code',
                'sec.name as section_name',
                'sec.grade_level',
                't.name as term_name',
                'ay.name as academic_year_name'
            )
            ->orderBy('sub.name')
            ->orderBy('sec.name')
            ->get();

        return response()->json([
            'assignments' => $assignments,
        ]);
    }

    /**
     * Get assessments for a teacher assignment.
     */
    public function getAssessments(Request $request)
    {
        $validated = $request->validate([
            'assignment_id' => 'required|integer|exists:teacher_assignments,id',
        ]);

        $assessments = DB::table('assessments')
            ->where('assignment_id', $validated['assignment_id'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'assessments' => $assessments,
        ]);
    }

    /**
     * Get students belonging to an assessment's assigned section.
     */
    public function getStudentsForAssessment($assessmentId)
    {
        $assessment = DB::table('assessments as a')
            ->join(
                'teacher_assignments as ta',
                'ta.id',
                '=',
                'a.assignment_id'
            )
            ->where('a.id', $assessmentId)
            ->select(
                'a.id',
                'a.title',
                'a.type',
                'a.max_score',
                'a.weight',
                'ta.section_id'
            )
            ->first();

        if (!$assessment) {
            return response()->json([
                'message' => 'Assessment not found.',
            ], 404);
        }

        $students = DB::table('students')
            ->where('section_id', $assessment->section_id)
            ->select('id', 'admission_no', 'full_name')
            ->orderBy('full_name')
            ->get();

        return response()->json([
            'assessment' => $assessment,
            'students' => $students,
        ]);
    }

    /**
     * Get saved marks and all students for an assessment.
     */
    public function getMarksForAssessment($assessmentId)
    {
        $assessment = DB::table('assessments as a')
            ->join(
                'teacher_assignments as ta',
                'ta.id',
                '=',
                'a.assignment_id'
            )
            ->where('a.id', $assessmentId)
            ->select(
                'a.id',
                'a.title',
                'a.type',
                'a.max_score',
                'a.weight',
                'ta.section_id'
            )
            ->first();

        if (!$assessment) {
            return response()->json([
                'message' => 'Assessment not found.',
            ], 404);
        }

        $students = DB::table('students as s')
            ->leftJoin('marks as m', function ($join) use ($assessmentId) {
                $join->on('m.student_id', '=', 's.id')
                    ->where('m.assessment_id', '=', $assessmentId);
            })
            ->where('s.section_id', $assessment->section_id)
            ->select(
                's.id as student_id',
                's.admission_no',
                's.full_name',
                'm.id as mark_id',
                'm.score',
                'm.status',
                'm.entered_at'
            )
            ->orderBy('s.full_name')
            ->get();

        return response()->json([
            'assessment' => $assessment,
            'students' => $students,
        ]);
    }

    /**
     * Create an assessment with a maximum total weight of 100%.
     */
    public function storeAssessment(Request $request)
    {
        $validated = $request->validate([
            'assignment_id' => 'required|integer|exists:teacher_assignments,id',
            'title' => 'required|string|max:255',
            'type' => 'required|in:homework,quiz,assignment,midterm,final',
            'max_score' => 'required|numeric|gt:0|max:999.99',
            'weight' => 'required|numeric|min:0|max:100',
            'due_date' => 'nullable|date',
        ]);

        $assessmentId = DB::transaction(function () use ($validated) {

            // Lock the teaching assignment to prevent simultaneous
            // assessment creation from exceeding the weight limit.
            $assignment = DB::table('teacher_assignments')
                ->where('id', $validated['assignment_id'])
                ->lockForUpdate()
                ->first();

            if (!$assignment) {
                throw ValidationException::withMessages([
                    'assignment_id' => 'The selected teaching assignment does not exist.',
                ]);
            }

            // Calculate the total weight of all existing assessments
            // for this teaching assignment.
            $currentWeight = DB::table('assessments')
                ->where('assignment_id', $validated['assignment_id'])
                ->sum('weight');

            // Convert percentages into integer hundredths
            // to avoid floating-point comparison errors.
            $currentWeightInHundredths = (int) round(
                (float) $currentWeight * 100
            );

            $newWeightInHundredths = (int) round(
                (float) $validated['weight'] * 100
            );

            $maximumWeight = 10000; // 100.00%

            if (
                $currentWeightInHundredths + $newWeightInHundredths
                > $maximumWeight
            ) {
                $remainingWeight = max(
                    0,
                    ($maximumWeight - $currentWeightInHundredths) / 100
                );

                throw ValidationException::withMessages([
                    'weight' => "Assessment weight exceeds the 100% limit. Only {$remainingWeight}% remains for this teaching assignment.",
                ]);
            }

            // Insert the assessment after validation succeeds.
            return DB::table('assessments')->insertGetId([
                'assignment_id' => $validated['assignment_id'],
                'title' => $validated['title'],
                'type' => $validated['type'],
                'max_score' => $validated['max_score'],
                'weight' => $validated['weight'],
                'due_date' => $validated['due_date'] ?? null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        return response()->json([
            'message' => 'Assessment created successfully.',
            'assessment_id' => $assessmentId,
        ], 201);
    }

    /**
     * Save marks for multiple students.
     */
    public function storeMarks(Request $request)
    {
        $validated = $request->validate([
            'assessment_id' => 'required|integer|exists:assessments,id',
            'records' => 'required|array|min:1',
            'records.*.student_id' => 'required|integer|distinct|exists:students,id',
            'records.*.score' => 'required|numeric|min:0|max:999.99',
            'records.*.status' => 'sometimes|in:draft,submitted',
        ]);

        $assessment = DB::table('assessments')
            ->join(
                'teacher_assignments',
                'teacher_assignments.id',
                '=',
                'assessments.assignment_id'
            )
            ->where('assessments.id', $validated['assessment_id'])
            ->select(
                'assessments.id',
                'assessments.max_score',
                'teacher_assignments.section_id'
            )
            ->first();

        if (!$assessment) {
            return response()->json([
                'message' => 'Assessment not found.',
            ], 404);
        }

        $studentIds = array_column($validated['records'], 'student_id');

        $validStudentCount = DB::table('students')
            ->where('section_id', $assessment->section_id)
            ->whereIn('id', $studentIds)
            ->count();

        if ($validStudentCount !== count($studentIds)) {
            throw ValidationException::withMessages([
                'records' => 'All students must belong to the assessment section.',
            ]);
        }

        foreach ($validated['records'] as $index => $record) {
            if ($record['score'] > $assessment->max_score) {
                throw ValidationException::withMessages([
                    "records.$index.score" =>
                        "Score cannot exceed the assessment maximum of {$assessment->max_score}.",
                ]);
            }
        }

        DB::transaction(function () use ($validated) {
            foreach ($validated['records'] as $record) {
                $existing = DB::table('marks')
                    ->where('assessment_id', $validated['assessment_id'])
                    ->where('student_id', $record['student_id'])
                    ->lockForUpdate()
                    ->first();

                if ($existing && $existing->status === 'locked') {
                    throw ValidationException::withMessages([
                        'records' => 'Locked marks cannot be modified.',
                    ]);
                }

                $values = [
                    'score' => $record['score'],
                    'status' => $record['status']
                        ?? ($existing->status ?? 'draft'),
                    'entered_at' => now(),
                    'updated_at' => now(),
                ];

                if ($existing) {
                    DB::table('marks')
                        ->where('id', $existing->id)
                        ->update($values);
                } else {
                    DB::table('marks')->insert([
                        'assessment_id' => $validated['assessment_id'],
                        'student_id' => $record['student_id'],
                        ...$values,
                        'created_at' => now(),
                    ]);
                }
            }
        });

        return response()->json([
            'message' => 'Student marks saved successfully.',
        ]);
    }
}
