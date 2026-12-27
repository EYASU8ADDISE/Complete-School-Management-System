<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class GradingManagementTest extends TestCase
{
    use RefreshDatabase;

    private const BASE = '/api/v1/group3/grading-policies';

    /**
     * @return array{scales: array<int, array{grade: string, min_mark: float|int, max_mark: float|int}>}
     */
    private function defaultScales(): array
    {
        return [
            'scales' => [
                ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
                ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 89.99],
                ['grade' => 'C', 'min_mark' => 60, 'max_mark' => 79.99],
                ['grade' => 'D', 'min_mark' => 50, 'max_mark' => 59.99],
                ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 49.99],
            ],
        ];
    }

    /**
     * @return array<string, int>
     */
    private function seedAcademicSetup(): array
    {
        $schoolId = DB::table('schools')->insertGetId([
            'name' => 'Wachemo Test School',
            'code' => 'WTS-01',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $otherSchoolId = DB::table('schools')->insertGetId([
            'name' => 'Other School',
            'code' => 'OTH-01',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $academicYearId = DB::table('academic_years')->insertGetId([
            'school_id' => $schoolId,
            'name' => '2026/2027',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $otherYearId = DB::table('academic_years')->insertGetId([
            'school_id' => $otherSchoolId,
            'name' => '2026/2027',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $termId = DB::table('terms')->insertGetId([
            'academic_year_id' => $academicYearId,
            'name' => 'Semester 1',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $sectionId = DB::table('sections')->insertGetId([
            'school_id' => $schoolId,
            'grade_level' => 'Grade 10',
            'name' => '10A',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return compact(
            'schoolId',
            'otherSchoolId',
            'academicYearId',
            'otherYearId',
            'termId',
            'sectionId'
        );
    }

    /**
     * @param  array<string, int>  $setup
     * @return array<string, mixed>
     */
    private function seedMarks(array $setup): array
    {
        $mathId = DB::table('subjects')->insertGetId([
            'school_id' => $setup['schoolId'],
            'name' => 'Mathematics',
            'code' => 'MATH-10',
            'grade_level' => 'Grade 10',
            'weekly_periods' => 5,
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $englishId = DB::table('subjects')->insertGetId([
            'school_id' => $setup['schoolId'],
            'name' => 'English',
            'code' => 'ENG-10',
            'grade_level' => 'Grade 10',
            'weekly_periods' => 4,
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $staffId = DB::table('staff')->insertGetId([
            'school_id' => $setup['schoolId'],
            'employee_code' => 'TCH-001',
            'full_name' => 'Test Teacher',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $mathAssignmentId = DB::table('teacher_assignments')->insertGetId([
            'staff_id' => $staffId,
            'subject_id' => $mathId,
            'section_id' => $setup['sectionId'],
            'term_id' => $setup['termId'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $englishAssignmentId = DB::table('teacher_assignments')->insertGetId([
            'staff_id' => $staffId,
            'subject_id' => $englishId,
            'section_id' => $setup['sectionId'],
            'term_id' => $setup['termId'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $mathQuizId = DB::table('assessments')->insertGetId([
            'assignment_id' => $mathAssignmentId,
            'title' => 'Math Quiz',
            'type' => 'quiz',
            'max_score' => 20,
            'weight' => 20,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $mathFinalId = DB::table('assessments')->insertGetId([
            'assignment_id' => $mathAssignmentId,
            'title' => 'Math Final',
            'type' => 'final',
            'max_score' => 80,
            'weight' => 80,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $englishExamId = DB::table('assessments')->insertGetId([
            'assignment_id' => $englishAssignmentId,
            'title' => 'English Exam',
            'type' => 'final',
            'max_score' => 100,
            'weight' => 100,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $students = [
            ['admission_no' => 'STU-001', 'full_name' => 'Hana Tefera'],
            ['admission_no' => 'STU-002', 'full_name' => 'Dawit Bekele'],
            ['admission_no' => 'STU-003', 'full_name' => 'Selamawit Tadesse'],
        ];

        $studentIds = [];

        foreach ($students as $student) {
            $studentIds[$student['admission_no']] = DB::table('students')->insertGetId([
                'section_id' => $setup['sectionId'],
                'admission_no' => $student['admission_no'],
                'full_name' => $student['full_name'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Hana: Math 18/20 + 76/80 = 94 (A), English 88 (B), average 91 (A)
        // Selamawit: Math 16/20 + 64/80 = 80 (B), English 84 (B), average 82 (B)
        // Dawit: Math 10/20 + 56/80 = 66 (C), English 78 (C), average 72 (C)
        $marks = [
            [$mathQuizId, $studentIds['STU-001'], 18],
            [$mathFinalId, $studentIds['STU-001'], 76],
            [$englishExamId, $studentIds['STU-001'], 88],
            [$mathQuizId, $studentIds['STU-002'], 10],
            [$mathFinalId, $studentIds['STU-002'], 56],
            [$englishExamId, $studentIds['STU-002'], 78],
            [$mathQuizId, $studentIds['STU-003'], 16],
            [$mathFinalId, $studentIds['STU-003'], 64],
            [$englishExamId, $studentIds['STU-003'], 84],
        ];

        foreach ($marks as [$assessmentId, $studentId, $score]) {
            DB::table('marks')->insert([
                'assessment_id' => $assessmentId,
                'student_id' => $studentId,
                'score' => $score,
                'status' => 'locked',
                'entered_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return [
            'math_id' => $mathId,
            'english_id' => $englishId,
            'student_ids' => $studentIds,
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function policyPayload(array $overrides = []): array
    {
        return array_merge([
            'school_id' => 1,
            'academic_year_id' => 1,
            'min_passing_mark' => 50,
            'enable_ranking' => true,
            'grade_scales' => $this->defaultScales()['scales'],
        ], $overrides);
    }

    public function test_policy_crud_works_and_persists_to_database(): void
    {
        $setup = $this->seedAcademicSetup();

        $this->getJson(self::BASE)
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('meta.total', 0)
            ->assertJsonCount(0, 'data');

        $createResponse = $this->postJson(self::BASE, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
        ]));

        $createResponse
            ->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.school_id', $setup['schoolId'])
            ->assertJsonPath('data.academic_year_id', $setup['academicYearId'])
            ->assertJsonPath('data.enable_ranking', true)
            ->assertJsonCount(5, 'data.grade_scales')
            ->assertJsonPath('warnings', []);

        $policyId = $createResponse->json('data.id');

        $this->assertDatabaseHas('grading_policies', [
            'id' => $policyId,
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
            'min_passing_mark' => 50.00,
            'enable_ranking' => 1,
        ]);

        $storedScales = json_decode(
            DB::table('grading_policies')->where('id', $policyId)->value('grade_scales'),
            true
        );
        $this->assertSame(['A', 'B', 'C', 'D', 'F'], array_column($storedScales, 'grade'));

        $this->getJson(self::BASE.'/'.$policyId)
            ->assertOk()
            ->assertJsonPath('data.id', $policyId)
            ->assertJsonPath('data.school_name', 'Wachemo Test School')
            ->assertJsonPath('data.academic_year_name', '2026/2027');

        $updatedScales = [
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 89.99],
            ['grade' => 'C', 'min_mark' => 60, 'max_mark' => 79.99],
            ['grade' => 'D', 'min_mark' => 55, 'max_mark' => 59.99],
            ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 54.99],
        ];

        $this->putJson(self::BASE.'/'.$policyId, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
            'min_passing_mark' => 55,
            'enable_ranking' => false,
            'grade_scales' => $updatedScales,
        ]))
            ->assertOk()
            ->assertJsonPath('data.min_passing_mark', 55)
            ->assertJsonPath('data.enable_ranking', false)
            ->assertJsonPath('data.grade_scales.3.min_mark', 55);

        $this->assertDatabaseHas('grading_policies', [
            'id' => $policyId,
            'min_passing_mark' => 55.00,
            'enable_ranking' => 0,
        ]);

        $this->deleteJson(self::BASE.'/'.$policyId)
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('grading_policies', ['id' => $policyId]);

        $this->getJson(self::BASE.'/'.$policyId)
            ->assertNotFound()
            ->assertJsonPath('success', false);

        $this->deleteJson(self::BASE.'/'.$policyId)
            ->assertNotFound()
            ->assertJsonPath('message', 'Grading policy not found.');
    }

    public function test_validation_rejects_missing_fields_overlaps_invalid_years_and_duplicates(): void
    {
        $setup = $this->seedAcademicSetup();

        $this->postJson(self::BASE, [])
            ->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors([
                'school_id',
                'academic_year_id',
                'min_passing_mark',
                'enable_ranking',
                'grade_scales',
            ]);

        $overlapPayload = $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
            'grade_scales' => [
                ['grade' => 'A', 'min_mark' => 85, 'max_mark' => 100],
                ['grade' => 'B', 'min_mark' => 80, 'max_mark' => 90],
                ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 79.99],
            ],
        ]);

        $this->postJson(self::BASE, $overlapPayload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['grade_scales'])
            ->assertJsonPath('message', 'Grade ranges overlap: "B" (80-90) and "A" (85-100).');

        $wrongYearPayload = $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['otherYearId'],
        ]);

        $this->postJson(self::BASE, $wrongYearPayload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['academic_year_id'])
            ->assertJsonPath('message', 'The selected academic year does not belong to the selected school.');

        $validPayload = $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
        ]);

        $this->postJson(self::BASE, $validPayload)->assertCreated();

        $this->postJson(self::BASE, $validPayload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['academic_year_id'])
            ->assertJsonPath('message', 'A grading policy already exists for the selected school and academic year.');
    }

    public function test_grade_calculation_uses_marks_weights_averages_ranking_and_filters(): void
    {
        $setup = $this->seedAcademicSetup();
        $marksSetup = $this->seedMarks($setup);

        $policyId = $this->postJson(self::BASE, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
        ]))->assertCreated()->json('data.id');

        $response = $this->postJson(self::BASE.'/'.$policyId.'/calculate', [
            'term_id' => $setup['termId'],
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.summary.students_count', 3)
            ->assertJsonPath('data.summary.subjects_count', 2)
            ->assertJsonPath('data.summary.assessments_count', 3)
            ->assertJsonPath('data.summary.marks_count', 9)
            ->assertJsonPath('data.summary.class_average', 81.67)
            ->assertJsonPath('data.summary.highest_average', 91)
            ->assertJsonPath('data.summary.lowest_average', 72)
            ->assertJsonPath('data.summary.passed_students', 3)
            ->assertJsonPath('data.summary.failed_students', 0)
            ->assertJsonPath('data.summary.pass_rate', 100)
            ->assertJsonPath('data.summary.ranking_enabled', true);

        $students = collect($response->json('data.students'))->keyBy('admission_no');

        $this->assertSame('Hana Tefera', $students['STU-001']['student_name']);
        $this->assertEquals(94.0, $students['STU-001']['subjects'][1]['total_mark']);
        $this->assertSame('A', $students['STU-001']['subjects'][1]['letter_grade']);
        $this->assertSame('Mathematics', $students['STU-001']['subjects'][1]['subject_name']);
        $this->assertEquals(88.0, $students['STU-001']['subjects'][0]['total_mark']);
        $this->assertSame('B', $students['STU-001']['subjects'][0]['letter_grade']);
        $this->assertEquals(91.0, $students['STU-001']['average']);
        $this->assertSame('A', $students['STU-001']['letter_grade']);
        $this->assertSame('Pass', $students['STU-001']['pass_status']);
        $this->assertSame(1, $students['STU-001']['rank']);

        $this->assertEquals(82.0, $students['STU-003']['average']);
        $this->assertSame('B', $students['STU-003']['letter_grade']);
        $this->assertSame(2, $students['STU-003']['rank']);

        $this->assertEquals(72.0, $students['STU-002']['average']);
        $this->assertSame('C', $students['STU-002']['letter_grade']);
        $this->assertSame(3, $students['STU-002']['rank']);

        // Subject filter: only Mathematics is calculated.
        $mathResponse = $this->postJson(self::BASE.'/'.$policyId.'/calculate', [
            'subject_id' => $marksSetup['math_id'],
        ])->assertOk();

        $mathStudents = collect($mathResponse->json('data.students'))->keyBy('admission_no');
        $this->assertSame(1, $mathResponse->json('data.summary.subjects_count'));
        $this->assertEquals(94.0, $mathStudents['STU-001']['average']);
        $this->assertEquals(80.0, $mathStudents['STU-003']['average']);
        $this->assertEquals(66.0, $mathStudents['STU-002']['average']);
        $this->assertSame('Mathematics', $mathStudents['STU-001']['subjects'][0]['subject_name']);
    }

    public function test_ranking_can_be_disabled_and_pass_fail_uses_configured_minimum(): void
    {
        $setup = $this->seedAcademicSetup();
        $this->seedMarks($setup);

        $policyId = $this->postJson(self::BASE, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
        ]))->assertCreated()->json('data.id');

        // Hana average 91, Selamawit 82, Dawit 72. With minimum 90 only Hana passes.
        $updatedScales = [
            ['grade' => 'A', 'min_mark' => 90, 'max_mark' => 100],
            ['grade' => 'B', 'min_mark' => 82, 'max_mark' => 89.99],
            ['grade' => 'C', 'min_mark' => 72, 'max_mark' => 81.99],
            ['grade' => 'D', 'min_mark' => 60, 'max_mark' => 71.99],
            ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 59.99],
        ];

        $this->putJson(self::BASE.'/'.$policyId, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
            'min_passing_mark' => 90,
            'enable_ranking' => false,
            'grade_scales' => $updatedScales,
        ]))->assertOk();

        $response = $this->postJson(self::BASE.'/'.$policyId.'/calculate', [
            'term_id' => $setup['termId'],
        ])->assertOk();

        $response
            ->assertJsonPath('data.summary.passed_students', 1)
            ->assertJsonPath('data.summary.failed_students', 2)
            ->assertJsonPath('data.summary.pass_rate', 33.3)
            ->assertJsonPath('data.summary.ranking_enabled', false);

        $students = collect($response->json('data.students'))->keyBy('admission_no');

        $this->assertNull($students['STU-001']['rank']);
        $this->assertNull($students['STU-002']['rank']);
        $this->assertNull($students['STU-003']['rank']);
        $this->assertSame('Pass', $students['STU-001']['pass_status']);
        $this->assertSame('Fail', $students['STU-003']['pass_status']);
        $this->assertSame('Fail', $students['STU-002']['pass_status']);

        // Overall pass/fail uses the average, while each subject is also checked
        // against the minimum: Hana averages 91 (Pass) but English 88 is a Fail.
        // Selamawit's Math (80) and English (84) are both below 90.
        $this->assertSame(1, $students['STU-001']['subjects_failed']);
        $this->assertSame(1, $students['STU-001']['subjects_passed']);
        $this->assertSame(2, $students['STU-003']['subjects_failed']);
    }

    public function test_calculation_returns_empty_result_when_no_marks_exist_and_handles_missing_policy(): void
    {
        $setup = $this->seedAcademicSetup();

        $policyId = $this->postJson(self::BASE, $this->policyPayload([
            'school_id' => $setup['schoolId'],
            'academic_year_id' => $setup['academicYearId'],
        ]))->assertCreated()->json('data.id');

        $this->postJson(self::BASE.'/'.$policyId.'/calculate', [])
            ->assertOk()
            ->assertJsonPath('data.summary.students_count', 0)
            ->assertJsonPath('data.summary.class_average', null)
            ->assertJsonPath('data.summary.pass_rate', null)
            ->assertJsonCount(0, 'data.students');

        $this->postJson(self::BASE.'/99999/calculate', [])
            ->assertNotFound()
            ->assertJsonPath('message', 'Grading policy not found.');
    }

    public function test_options_endpoint_returns_lookup_lists(): void
    {
        $this->seedAcademicSetup();

        $this->getJson(self::BASE.'/options')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.schools.0.name', 'Other School')
            ->assertJsonCount(2, 'data.schools')
            ->assertJsonCount(2, 'data.academic_years')
            ->assertJsonCount(1, 'data.terms')
            ->assertJsonCount(1, 'data.sections')
            ->assertJsonCount(0, 'data.subjects');
    }
}
