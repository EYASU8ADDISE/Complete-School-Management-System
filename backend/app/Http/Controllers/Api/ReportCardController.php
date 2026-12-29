<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GradingPolicy;
use App\Services\GradingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportCardController extends Controller
{
    /** @var array<string, float> */
    private const GRADE_POINTS = [
        'A+' => 4.0,
        'A' => 4.0,
        'A-' => 3.75,
        'B+' => 3.5,
        'B' => 3.0,
        'B-' => 2.75,
        'C+' => 2.5,
        'C' => 2.0,
        'C-' => 1.75,
        'D' => 1.0,
        'FX' => 0.0,
        'F' => 0.0,
    ];

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'term_id' => ['nullable', 'integer', 'exists:terms,id'],
            'student_id' => ['nullable', 'integer', 'exists:students,id'],
        ]);

        $reportCards = DB::table('report_cards as rc')
            ->join('students as st', 'st.id', '=', 'rc.student_id')
            ->join('terms as te', 'te.id', '=', 'rc.term_id')
            ->join('academic_years as ay', 'ay.id', '=', 'te.academic_year_id')
            ->whereNotNull('rc.published_at')
            ->when(isset($validated['term_id']), fn ($query) => $query->where('rc.term_id', $validated['term_id']))
            ->when(isset($validated['student_id']), fn ($query) => $query->where('rc.student_id', $validated['student_id']))
            ->orderByDesc('ay.id')
            ->orderByDesc('te.id')
            ->orderBy('st.full_name')
            ->get(['rc.id', 'rc.student_id', 'st.admission_no', 'st.full_name', 'rc.term_id', 'te.name as term_name', 'ay.name as academic_year', 'rc.total_score', 'rc.average', 'rc.rank', 'rc.promotion_decision', 'rc.published_at']);

        return response()->json(['report_cards' => $reportCards]);
    }

    public function show(int $reportCard): JsonResponse
    {
        $card = DB::table('report_cards as rc')
            ->join('students as st', 'st.id', '=', 'rc.student_id')
            ->join('terms as te', 'te.id', '=', 'rc.term_id')
            ->where('rc.id', $reportCard)
            ->whereNotNull('rc.published_at')
            ->first(['rc.*', 'st.admission_no', 'st.full_name', 'te.name as term_name']);
        abort_if($card === null, 404);

        $card->subjects = DB::table('report_card_subjects as rcs')
            ->join('subjects as su', 'su.id', '=', 'rcs.subject_id')
            ->where('rcs.report_card_id', $reportCard)
            ->orderBy('su.name')
            ->get(['su.name', 'su.code', 'rcs.total_score', 'rcs.maximum_score', 'rcs.percentage', 'rcs.letter_grade', 'rcs.grade_points', 'rcs.grade_status', 'rcs.remarks']);

        return response()->json(['report_card' => $card]);
    }

    public function transcript(int $student): JsonResponse
    {
        abort_unless(DB::table('students')->where('id', $student)->exists(), 404);

        $cards = DB::table('report_cards as rc')
            ->join('terms as te', 'te.id', '=', 'rc.term_id')
            ->join('academic_years as ay', 'ay.id', '=', 'te.academic_year_id')
            ->where('rc.student_id', $student)
            ->whereNotNull('rc.published_at')
            ->orderByDesc('ay.id')
            ->orderByDesc('te.id')
            ->get(['rc.id', 'rc.term_id', 'te.name as term_name', 'ay.name as academic_year', 'rc.total_score', 'rc.average', 'rc.rank', 'rc.promotion_decision', 'rc.published_at']);

        return response()->json(['student_id' => $student, 'transcript' => $cards]);
    }

    public function generate(Request $request, GradingService $gradingService): JsonResponse
    {
        $validated = $request->validate(['term_id' => ['required', 'integer', 'exists:terms,id']]);
        $term = DB::table('terms as te')
            ->join('academic_years as ay', 'ay.id', '=', 'te.academic_year_id')
            ->where('te.id', $validated['term_id'])
            ->first(['te.id', 'te.academic_year_id', 'ay.school_id']);

        $policy = GradingPolicy::query()
            ->where('school_id', $term->school_id)
            ->where('academic_year_id', $term->academic_year_id)
            ->first();
        if ($policy === null) {
            return response()->json(['message' => 'Create a grading policy for this school and academic year before generating report cards.'], 422);
        }

        if (! $this->allAssignedMarksAreLocked($validated['term_id'])) {
            return response()->json(['message' => 'Report cards require a mark approved and locked for every student in every assigned assessment.'], 422);
        }

        $calculation = $gradingService->calculate($policy, ['term_id' => $validated['term_id']]);
        $students = $calculation['students'] ?? [];
        if ($students === []) {
            return response()->json(['message' => 'There are no graded students for this term.'], 422);
        }

        DB::transaction(function () use ($students, $validated): void {
            foreach ($students as $student) {
                DB::table('report_cards')->updateOrInsert(
                    ['student_id' => $student['student_id'], 'term_id' => $validated['term_id']],
                    [
                        'total_score' => $student['total_score'],
                        'average' => $student['average'],
                        'rank' => $student['rank'],
                        'promotion_decision' => null,
                        'remarks' => null,
                        'published_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ],
                );

                $reportCardId = DB::table('report_cards')
                    ->where('student_id', $student['student_id'])
                    ->where('term_id', $validated['term_id'])
                    ->value('id');
                DB::table('report_card_subjects')->where('report_card_id', $reportCardId)->delete();

                foreach ($student['subjects'] as $subject) {
                    $letterGrade = strtoupper((string) ($subject['letter_grade'] ?? ''));
                    DB::table('report_card_subjects')->insert([
                        'report_card_id' => $reportCardId,
                        'subject_id' => $subject['subject_id'],
                        'total_score' => $subject['total_mark'],
                        'maximum_score' => 100,
                        'percentage' => $subject['total_mark'],
                        'letter_grade' => $subject['letter_grade'],
                        'grade_points' => self::GRADE_POINTS[$letterGrade] ?? null,
                        'grade_status' => $letterGrade === 'FX' ? 'retake_eligible' : ($letterGrade === 'F' ? 'failed' : 'graded'),
                        'remarks' => null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return response()->json(['message' => 'Report cards generated and published.', 'count' => count($students)]);
    }

    private function allAssignedMarksAreLocked(int $termId): bool
    {
        $assignments = DB::table('teacher_assignments')->where('term_id', $termId)->get(['id', 'section_id']);
        if ($assignments->isEmpty()) {
            return false;
        }

        foreach ($assignments as $assignment) {
            $studentIds = DB::table('students')->where('section_id', $assignment->section_id)->pluck('id');
            $assessmentIds = DB::table('assessments')->where('assignment_id', $assignment->id)->pluck('id');
            if ($studentIds->isEmpty() || $assessmentIds->isEmpty()) {
                return false;
            }

            foreach ($assessmentIds as $assessmentId) {
                $lockedCount = DB::table('marks')
                    ->where('assessment_id', $assessmentId)
                    ->where('status', 'locked')
                    ->whereIn('student_id', $studentIds)
                    ->distinct('student_id')
                    ->count('student_id');
                if ($lockedCount !== $studentIds->count()) {
                    return false;
                }
            }
        }

        return true;
    }
}
