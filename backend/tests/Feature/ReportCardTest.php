<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ReportCardTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_generates_report_card_and_student_transcript_from_locked_marks(): void
    {
        $schoolId = DB::table('schools')->insertGetId(['name' => 'Test School', 'code' => 'TS-01', 'created_at' => now(), 'updated_at' => now()]);
        $yearId = DB::table('academic_years')->insertGetId(['school_id' => $schoolId, 'name' => '2026/2027', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
        $termId = DB::table('terms')->insertGetId(['academic_year_id' => $yearId, 'name' => 'Term 1', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
        $sectionId = DB::table('sections')->insertGetId(['school_id' => $schoolId, 'grade_level' => 'Grade 10', 'name' => '10A', 'created_at' => now(), 'updated_at' => now()]);
        $studentId = DB::table('students')->insertGetId(['section_id' => $sectionId, 'admission_no' => 'STU-001', 'full_name' => 'Hana Tefera', 'created_at' => now(), 'updated_at' => now()]);
        $subjectId = DB::table('subjects')->insertGetId(['school_id' => $schoolId, 'name' => 'Mathematics', 'code' => 'MATH-10', 'grade_level' => 'Grade 10', 'weekly_periods' => 5, 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()]);
        $staffId = DB::table('staff')->insertGetId(['school_id' => $schoolId, 'employee_code' => 'TCH-01', 'full_name' => 'Test Teacher', 'created_at' => now(), 'updated_at' => now()]);
        $assignmentId = DB::table('teacher_assignments')->insertGetId(['staff_id' => $staffId, 'subject_id' => $subjectId, 'section_id' => $sectionId, 'term_id' => $termId, 'created_at' => now(), 'updated_at' => now()]);
        $assessmentId = DB::table('assessments')->insertGetId(['assignment_id' => $assignmentId, 'title' => 'Final Exam', 'type' => 'final', 'max_score' => 100, 'weight' => 100, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('marks')->insert(['assessment_id' => $assessmentId, 'student_id' => $studentId, 'score' => 92, 'status' => 'locked', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('grading_policies')->insert(['school_id' => $schoolId, 'academic_year_id' => $yearId, 'min_passing_mark' => 50, 'enable_ranking' => true, 'grade_scales' => json_encode([['grade' => 'A+', 'min_mark' => 90, 'max_mark' => 100], ['grade' => 'F', 'min_mark' => 0, 'max_mark' => 29.99]]), 'created_at' => now(), 'updated_at' => now()]);

        $response = $this->postJson('/api/v1/group3/report-cards/generate', ['term_id' => $termId]);
        $response->assertOk()->assertJsonPath('count', 1);

        $card = DB::table('report_cards')->where('student_id', $studentId)->where('term_id', $termId)->first();
        $this->assertNotNull($card);
        $this->assertNotNull($card->published_at);
        $this->assertNull($card->promotion_decision);
        $this->assertDatabaseHas('report_card_subjects', ['report_card_id' => $card->id, 'subject_id' => $subjectId, 'letter_grade' => 'A+', 'grade_points' => 4]);

        $this->getJson('/api/v1/group3/report-cards')->assertOk()->assertJsonPath('report_cards.0.admission_no', 'STU-001');
        $this->getJson('/api/v1/group3/report-cards/'.$card->id)->assertOk()->assertJsonPath('report_card.subjects.0.letter_grade', 'A+');
        $this->getJson('/api/v1/group3/students/'.$studentId.'/transcript')->assertOk()->assertJsonPath('transcript.0.term_name', 'Term 1');
    }

    public function test_it_will_not_generate_report_cards_until_all_assessment_marks_are_locked(): void
    {
        $schoolId = DB::table('schools')->insertGetId(['name' => 'Test School', 'code' => 'TS-02', 'created_at' => now(), 'updated_at' => now()]);
        $yearId = DB::table('academic_years')->insertGetId(['school_id' => $schoolId, 'name' => '2026/2027', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
        $termId = DB::table('terms')->insertGetId(['academic_year_id' => $yearId, 'name' => 'Term 1', 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);
        $sectionId = DB::table('sections')->insertGetId(['school_id' => $schoolId, 'grade_level' => 'Grade 10', 'name' => '10A', 'created_at' => now(), 'updated_at' => now()]);
        $studentId = DB::table('students')->insertGetId(['section_id' => $sectionId, 'admission_no' => 'STU-002', 'full_name' => 'Dawit Bekele', 'created_at' => now(), 'updated_at' => now()]);
        $subjectId = DB::table('subjects')->insertGetId(['school_id' => $schoolId, 'name' => 'English', 'code' => 'ENG-10', 'grade_level' => 'Grade 10', 'weekly_periods' => 4, 'status' => 'approved', 'created_at' => now(), 'updated_at' => now()]);
        $staffId = DB::table('staff')->insertGetId(['school_id' => $schoolId, 'employee_code' => 'TCH-02', 'full_name' => 'Test Teacher', 'created_at' => now(), 'updated_at' => now()]);
        $assignmentId = DB::table('teacher_assignments')->insertGetId(['staff_id' => $staffId, 'subject_id' => $subjectId, 'section_id' => $sectionId, 'term_id' => $termId, 'created_at' => now(), 'updated_at' => now()]);
        $assessmentId = DB::table('assessments')->insertGetId(['assignment_id' => $assignmentId, 'title' => 'Quiz', 'type' => 'quiz', 'max_score' => 20, 'weight' => 20, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('marks')->insert(['assessment_id' => $assessmentId, 'student_id' => $studentId, 'score' => 18, 'status' => 'submitted', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('grading_policies')->insert(['school_id' => $schoolId, 'academic_year_id' => $yearId, 'min_passing_mark' => 50, 'enable_ranking' => true, 'grade_scales' => json_encode([['grade' => 'A', 'min_mark' => 80, 'max_mark' => 100]]), 'created_at' => now(), 'updated_at' => now()]);

        $this->postJson('/api/v1/group3/report-cards/generate', ['term_id' => $termId])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Report cards require a mark approved and locked for every student in every assigned assessment.');

        $this->assertDatabaseCount('report_cards', 0);
    }
}
