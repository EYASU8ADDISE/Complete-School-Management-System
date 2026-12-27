<?php

namespace App\Services;

use App\Models\GradingPolicy;
use Illuminate\Support\Facades\DB;

class GradingService
{
    /**
     * Validate and normalize a submitted grade scale configuration.
     *
     * Each scale item must contain: grade, min_mark, max_mark.
     * Ranges are inclusive and may not overlap. Gaps are allowed but are
     * reported separately by coverageWarnings().
     *
     * @param  array<int, mixed>  $scales
     * @return array{
     *     valid: bool,
     *     errors: array<int, string>,
     *     scales: array<int, array{grade: string, min_mark: float, max_mark: float}>
     * }
     */
    public function validateGradeScales(array $scales): array
    {
        $errors = [];
        $normalized = [];
        $seenGrades = [];

        foreach (array_values($scales) as $index => $scale) {
            $row = $index + 1;

            if (! is_array($scale)) {
                $errors[] = "Grade scale row {$row}: each grade range must be an object.";

                continue;
            }

            $grade = strtoupper(trim((string) ($scale['grade'] ?? '')));

            if ($grade === '') {
                $errors[] = "Grade scale row {$row}: grade letter is required.";

                continue;
            }

            $gradeKey = mb_strtolower($grade);

            if (isset($seenGrades[$gradeKey])) {
                $errors[] = "Grade scale row {$row}: grade \"{$grade}\" is duplicated.";
            }

            $seenGrades[$gradeKey] = true;

            if (
                ! isset($scale['min_mark'], $scale['max_mark'])
                || ! is_numeric($scale['min_mark'])
                || ! is_numeric($scale['max_mark'])
            ) {
                $errors[] = "Grade \"{$grade}\": minimum and maximum marks must be numeric.";

                continue;
            }

            $min = round((float) $scale['min_mark'], 2);
            $max = round((float) $scale['max_mark'], 2);

            if ($min < 0 || $min > 100 || $max < 0 || $max > 100) {
                $errors[] = "Grade \"{$grade}\": marks must be between 0 and 100.";
            }

            if ($min > $max) {
                $errors[] = "Grade \"{$grade}\": minimum mark cannot be greater than maximum mark.";
            }

            $normalized[] = [
                'grade' => $grade,
                'min_mark' => $min,
                'max_mark' => $max,
            ];
        }

        $ascending = $normalized;
        usort($ascending, fn (array $a, array $b): int => [$a['min_mark'], $a['max_mark']] <=> [$b['min_mark'], $b['max_mark']]);

        for ($i = 1, $count = count($ascending); $i < $count; $i++) {
            $previous = $ascending[$i - 1];
            $current = $ascending[$i];

            if ($current['min_mark'] <= $previous['max_mark']) {
                $errors[] = sprintf(
                    'Grade ranges overlap: "%s" (%s-%s) and "%s" (%s-%s).',
                    $previous['grade'],
                    $this->formatMark($previous['min_mark']),
                    $this->formatMark($previous['max_mark']),
                    $current['grade'],
                    $this->formatMark($current['min_mark']),
                    $this->formatMark($current['max_mark'])
                );
            }
        }

        // Store and return grade scales from highest to lowest.
        usort($normalized, fn (array $a, array $b): int => [$b['min_mark'], $b['max_mark']] <=> [$a['min_mark'], $a['max_mark']]);

        return [
            'valid' => $errors === [],
            'errors' => array_values(array_unique($errors)),
            'scales' => $normalized,
        ];
    }

    /**
     * Normalize stored grade scales for API output and calculations.
     *
     * @param  array<int, mixed>  $scales
     * @return array<int, array{grade: string, min_mark: float, max_mark: float}>
     */
    public function normalizeScales(array $scales): array
    {
        $normalized = [];

        foreach ($scales as $scale) {
            if (! is_array($scale)) {
                continue;
            }

            $grade = strtoupper(trim((string) ($scale['grade'] ?? '')));

            if ($grade === '' || ! isset($scale['min_mark'], $scale['max_mark'])) {
                continue;
            }

            if (! is_numeric($scale['min_mark']) || ! is_numeric($scale['max_mark'])) {
                continue;
            }

            $normalized[] = [
                'grade' => $grade,
                'min_mark' => round((float) $scale['min_mark'], 2),
                'max_mark' => round((float) $scale['max_mark'], 2),
            ];
        }

        usort($normalized, fn (array $a, array $b): int => [$b['min_mark'], $b['max_mark']] <=> [$a['min_mark'], $a['max_mark']]);

        return $normalized;
    }

    /**
     * Return human-readable warnings for mark ranges not covered by any grade.
     * Marks are handled with two decimal places of precision.
     *
     * @param  array<int, mixed>  $scales
     * @return array<int, string>
     */
    public function coverageWarnings(array $scales): array
    {
        $normalized = $this->normalizeScales($scales);

        if ($normalized === []) {
            return ['No grade scale ranges are configured.'];
        }

        $ascending = $normalized;
        usort($ascending, fn (array $a, array $b): int => [$a['min_mark'], $a['max_mark']] <=> [$b['min_mark'], $b['max_mark']]);

        $warnings = [];
        $coveredUntil = -0.01;
        $epsilon = 0.00001;

        foreach ($ascending as $scale) {
            $gapStart = round($coveredUntil + 0.01, 2);
            $gapEnd = round($scale['min_mark'] - 0.01, 2);

            if ($gapStart < 0) {
                $gapStart = 0.0;
            }

            if ($scale['min_mark'] > $coveredUntil + 0.01 + $epsilon) {
                $warnings[] = sprintf(
                    'No grade scale covers marks %s-%s.',
                    $this->formatMark($gapStart),
                    $this->formatMark($gapEnd)
                );
            }

            $coveredUntil = max($coveredUntil, $scale['max_mark']);
        }

        $finalGapStart = round($coveredUntil + 0.01, 2);

        if ($finalGapStart <= 100 + $epsilon) {
            $warnings[] = sprintf(
                'No grade scale covers marks %s-100.',
                $this->formatMark(max(0, $finalGapStart))
            );
        }

        return $warnings;
    }

    /**
     * Resolve a numeric mark to its configured letter grade.
     *
     * @param  array<int, array{grade: string, min_mark: float, max_mark: float}>  $scales
     */
    public function resolveGrade(float $mark, array $scales): ?string
    {
        $epsilon = 0.00001;

        foreach ($this->normalizeScales($scales) as $scale) {
            if ($mark >= $scale['min_mark'] - $epsilon && $mark <= $scale['max_mark'] + $epsilon) {
                return $scale['grade'];
            }
        }

        return null;
    }

    /**
     * Calculate subject marks, letter grades, averages and class ranks from
     * existing marks/assessments/teacher assignment records.
     *
     * Subject total is a weight-normalized percentage:
     *   sum((score / max_score) * weight) / sum(weight) * 100
     * Only assessments with a recorded mark count toward the denominator.
     * A student's average is the mean of their subject totals.
     *
     * @param  array{term_id?: int|null, section_id?: int|null, subject_id?: int|null}  $filters
     * @return array<string, mixed>
     */
    public function calculate(GradingPolicy $policy, array $filters = []): array
    {
        $termId = isset($filters['term_id']) ? (int) $filters['term_id'] : null;
        $sectionId = isset($filters['section_id']) ? (int) $filters['section_id'] : null;
        $subjectId = isset($filters['subject_id']) ? (int) $filters['subject_id'] : null;

        $scales = $this->normalizeScales($policy->grade_scales ?? []);
        $minPassing = (float) $policy->min_passing_mark;
        $rankingEnabled = (bool) $policy->enable_ranking;
        $epsilon = 0.00001;

        $rows = DB::table('marks as m')
            ->join('assessments as a', 'a.id', '=', 'm.assessment_id')
            ->join('teacher_assignments as ta', 'ta.id', '=', 'a.assignment_id')
            ->join('terms as t', 't.id', '=', 'ta.term_id')
            ->join('subjects as sub', 'sub.id', '=', 'ta.subject_id')
            ->join('sections as sec', 'sec.id', '=', 'ta.section_id')
            ->join('students as st', 'st.id', '=', 'm.student_id')
            ->where('t.academic_year_id', $policy->academic_year_id)
            ->where('sub.school_id', $policy->school_id)
            ->where('sec.school_id', $policy->school_id)
            ->whereNotNull('m.score')
            ->where('a.max_score', '>', 0)
            ->when($termId !== null, fn ($query) => $query->where('ta.term_id', $termId))
            ->when($sectionId !== null, fn ($query) => $query->where('ta.section_id', $sectionId))
            ->when($subjectId !== null, fn ($query) => $query->where('ta.subject_id', $subjectId))
            ->orderBy('m.id')
            ->select([
                'm.id as mark_id',
                'm.student_id',
                'm.assessment_id',
                'm.score',
                'm.status as mark_status',
                'a.max_score',
                'a.weight',
                'a.title as assessment_title',
                'a.type as assessment_type',
                'ta.term_id',
                'ta.subject_id',
                'ta.section_id',
                't.name as term_name',
                'sub.name as subject_name',
                'sub.code as subject_code',
                'sec.name as section_name',
                'sec.grade_level',
                'st.admission_no',
                'st.full_name as student_name',
            ])
            ->get();

        // If a student has more than one recorded mark for the same assessment,
        // keep the latest record (highest mark id).
        $latestMarks = [];

        foreach ($rows as $row) {
            $key = $row->student_id.':'.$row->assessment_id;
            $latestMarks[$key] = $row;
        }

        $prepared = [];

        foreach ($latestMarks as $row) {
            $studentId = (int) $row->student_id;
            $studentSubjectId = (int) $row->subject_id;

            if (! isset($prepared[$studentId])) {
                $prepared[$studentId] = [
                    'student_id' => $studentId,
                    'admission_no' => $row->admission_no,
                    'student_name' => $row->student_name,
                    'section_id' => (int) $row->section_id,
                    'section_name' => $row->section_name,
                    'grade_level' => $row->grade_level,
                    'subjects' => [],
                ];
            }

            if (! isset($prepared[$studentId]['subjects'][$studentSubjectId])) {
                $prepared[$studentId]['subjects'][$studentSubjectId] = [
                    'subject_id' => $studentSubjectId,
                    'subject_code' => $row->subject_code,
                    'subject_name' => $row->subject_name,
                    'weighted_score' => 0.0,
                    'weight_total' => 0.0,
                    'assessments_graded' => 0,
                ];
            }

            $weight = (float) $row->weight;
            $maxScore = (float) $row->max_score;

            if ($weight <= 0 || $maxScore <= 0) {
                continue;
            }

            $ratio = max(0.0, min(1.0, (float) $row->score / $maxScore));

            $prepared[$studentId]['subjects'][$studentSubjectId]['weighted_score'] += $ratio * $weight;
            $prepared[$studentId]['subjects'][$studentSubjectId]['weight_total'] += $weight;
            $prepared[$studentId]['subjects'][$studentSubjectId]['assessments_graded']++;
        }

        $students = [];
        $subjectIdsWithResults = [];

        foreach ($prepared as $rawStudent) {
            $subjectResults = [];

            foreach ($rawStudent['subjects'] as $subject) {
                if ($subject['weight_total'] <= 0) {
                    continue;
                }

                $totalMark = round(($subject['weighted_score'] / $subject['weight_total']) * 100, 2);
                $totalMark = max(0.0, min(100.0, $totalMark));
                $subjectIdsWithResults[$subject['subject_id']] = true;

                $subjectResults[] = [
                    'subject_id' => $subject['subject_id'],
                    'subject_code' => $subject['subject_code'],
                    'subject_name' => $subject['subject_name'],
                    'total_mark' => $totalMark,
                    'letter_grade' => $this->resolveGrade($totalMark, $scales),
                    'pass_status' => $totalMark + $epsilon >= $minPassing ? 'Pass' : 'Fail',
                    'assessments_graded' => $subject['assessments_graded'],
                ];
            }

            if ($subjectResults === []) {
                continue;
            }

            usort($subjectResults, fn (array $a, array $b): int => strcmp($a['subject_name'], $b['subject_name']) ?: strcmp($a['subject_code'], $b['subject_code']));

            $subjectsCount = count($subjectResults);
            $totalScore = round(array_sum(array_column($subjectResults, 'total_mark')), 2);
            $average = round($totalScore / $subjectsCount, 2);
            $failedSubjects = count(array_filter($subjectResults, fn (array $subject): bool => $subject['pass_status'] === 'Fail'));

            $students[] = [
                'student_id' => $rawStudent['student_id'],
                'admission_no' => $rawStudent['admission_no'],
                'student_name' => $rawStudent['student_name'],
                'section_id' => $rawStudent['section_id'],
                'section_name' => $rawStudent['section_name'],
                'grade_level' => $rawStudent['grade_level'],
                'subjects' => $subjectResults,
                'subjects_count' => $subjectsCount,
                'subjects_passed' => $subjectsCount - $failedSubjects,
                'subjects_failed' => $failedSubjects,
                'total_score' => $totalScore,
                'average' => $average,
                'letter_grade' => $this->resolveGrade($average, $scales),
                // Overall pass/fail is based on the student's average against min_passing_mark.
                'pass_status' => $average + $epsilon >= $minPassing ? 'Pass' : 'Fail',
                'rank' => null,
            ];
        }

        // Rank students within each section. Tied averages share the same rank
        // (standard competition ranking: 1, 2, 2, 4).
        $sectionGroups = [];

        foreach ($students as $index => $student) {
            $sectionGroups[$student['section_id']][] = $index;
        }

        ksort($sectionGroups);
        $orderedStudents = [];

        foreach ($sectionGroups as $indices) {
            usort($indices, function (int $a, int $b) use ($students): int {
                $averageComparison = $students[$b]['average'] <=> $students[$a]['average'];

                if ($averageComparison !== 0) {
                    return $averageComparison;
                }

                return strcmp($students[$a]['student_name'], $students[$b]['student_name'])
                    ?: ($students[$a]['student_id'] <=> $students[$b]['student_id']);
            });

            if ($rankingEnabled) {
                $lastAverage = null;
                $lastRank = 0;

                foreach ($indices as $position => $index) {
                    $currentAverage = $students[$index]['average'];

                    if ($lastAverage !== null && abs($currentAverage - $lastAverage) < $epsilon) {
                        $rank = $lastRank;
                    } else {
                        $rank = $position + 1;
                        $lastRank = $rank;
                        $lastAverage = $currentAverage;
                    }

                    $students[$index]['rank'] = $rank;
                }
            }

            foreach ($indices as $index) {
                $orderedStudents[] = $students[$index];
            }
        }

        $studentsCount = count($orderedStudents);
        $averages = array_column($orderedStudents, 'average');
        $passedStudents = count(array_filter($orderedStudents, fn (array $student): bool => $student['pass_status'] === 'Pass'));

        $summary = [
            'students_count' => $studentsCount,
            'subjects_count' => count($subjectIdsWithResults),
            'assessments_count' => count(array_unique(array_map(fn ($row): int => (int) $row->assessment_id, $latestMarks))),
            'marks_count' => count($latestMarks),
            'class_average' => $studentsCount > 0 ? round(array_sum($averages) / $studentsCount, 2) : null,
            'highest_average' => $studentsCount > 0 ? max($averages) : null,
            'lowest_average' => $studentsCount > 0 ? min($averages) : null,
            'passed_students' => $passedStudents,
            'failed_students' => $studentsCount - $passedStudents,
            'pass_rate' => $studentsCount > 0 ? round(($passedStudents / $studentsCount) * 100, 1) : null,
            'ranking_enabled' => $rankingEnabled,
        ];

        return [
            'filters' => [
                'term_id' => $termId,
                'section_id' => $sectionId,
                'subject_id' => $subjectId,
            ],
            'summary' => $summary,
            'students' => $orderedStudents,
            'warnings' => $this->coverageWarnings($scales),
            'generated_at' => now()->toISOString(),
        ];
    }

    /**
     * Format a mark without unnecessary trailing zeros (for messages only).
     */
    private function formatMark(float $mark): string
    {
        return rtrim(rtrim(number_format($mark, 2, '.', ''), '0'), '.');
    }
}
