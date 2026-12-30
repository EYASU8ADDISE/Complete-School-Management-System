<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class Task11AnalyticsSeeder extends Seeder
{
    public function run(): void
    {
        $school = DB::table('schools')->first();
        $year = DB::table('academic_years')->first();
        $term = DB::table('terms')->first();

        if (!$school ||  !$year ||  !$term) {
            throw new \RuntimeException(
                'School, academic year, or term is missing. Run Group3DemoSeeder first.'
            );
        }

        // Create or update the grading policy.
        DB::table('grading_policies')->updateOrInsert(
            [
                'school_id' => $school->id,
                'academic_year_id' => $year->id,
            ],
            [
                'min_passing_mark' => 50.00,
                'enable_ranking' => true,
                'grade_scales' => json_encode([
                    ['grade' => 'A', 'min' => 90, 'max' => 100],
                    ['grade' => 'B', 'min' => 80, 'max' => 89],
                    ['grade' => 'C', 'min' => 70, 'max' => 79],
                    ['grade' => 'D', 'min' => 50, 'max' => 69],
                    ['grade' => 'F', 'min' => 0, 'max' => 49],
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        // Sample analytics results for the five demo students.
        $records = [
            ['STU-001', 425, 85, 2, 'promoted', 'Good performance.'],
            ['STU-002', 225, 45, 5, 'repeated', 'Needs improvement.'],
            ['STU-003', 300, 60, 4, 'conditional', 'Conditional promotion.'],
            ['STU-004', 390, 78, 3, 'promoted', 'Good performance.'],
            ['STU-005', 460, 92, 1, 'promoted', 'Excellent performance.'],
        ];

        foreach ($records as $record) {
            $student = DB::table('students')
                ->where('admission_no', $record[0])
                ->first();

            if (!$student) {
                throw new \RuntimeException(
                    'Student not found: ' . $record[0]
                );
            }

            DB::table('report_cards')->updateOrInsert(
                [
                    'student_id' => $student->id,
                    'term_id' => $term->id,
                ],
                [
                    'total_score' => $record[1],
                    'average' => $record[2],
                    'rank' => $record[3],
                    'promotion_decision' => $record[4],
                    'remarks' => $record[5],
                    'published_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}