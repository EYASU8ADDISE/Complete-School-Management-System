<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->string('name');
            $table->string('code');
            $table->string('grade_level');
            $table->integer('weekly_periods')->default(4);
            $table->enum('status', ['pending', 'approved'])->default('approved');
            $table->timestamps();
        });

        Schema::create('teacher_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('section_id')->constrained('sections')->cascadeOnDelete();
            $table->foreignId('term_id')->constrained('terms')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('timetables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('teacher_assignments')->cascadeOnDelete();
            $table->enum('schedule_type', ['class', 'exam'])->default('class');
            $table->string('day_of_week');
            $table->integer('period_no');
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room');
            $table->timestamps();
        });

        Schema::create('grading_policies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->decimal('min_passing_mark', 5, 2)->default(50.00);
            $table->boolean('enable_ranking')->default(true);
            $table->json('grade_scales');
            $table->timestamps();
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('section_id')->constrained('sections')->cascadeOnDelete();
            $table->foreignId('staff_id')->constrained('staff')->cascadeOnDelete();
            $table->date('date');
            $table->enum('status', ['present', 'absent', 'late', 'excused'])->default('present');
            $table->string('remark')->nullable();
            $table->timestamps();
        });

        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('teacher_assignments')->cascadeOnDelete();
            $table->string('title');
            $table->enum('type', ['homework', 'quiz', 'assignment', 'midterm', 'final'])->default('quiz');
            $table->decimal('max_score', 5, 2);
            $table->decimal('weight', 5, 2);
            $table->date('due_date')->nullable();
            $table->timestamps();
        });

        Schema::create('marks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')->constrained('assessments')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('score', 5, 2);
            $table->enum('status', ['draft', 'submitted', 'returned', 'locked'])->default('draft');
            $table->text('correction_reason')->nullable();
            $table->timestamp('entered_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('report_cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('term_id')->constrained('terms')->cascadeOnDelete();
            $table->decimal('total_score', 7, 2);
            $table->decimal('average', 5, 2);
            $table->integer('rank')->nullable();
            $table->enum('promotion_decision', ['promoted', 'repeated', 'conditional'])->default('promoted');
            $table->text('remarks')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_cards');
        Schema::dropIfExists('marks');
        Schema::dropIfExists('assessments');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('grading_policies');
        Schema::dropIfExists('timetables');
        Schema::dropIfExists('teacher_assignments');
        Schema::dropIfExists('subjects');
    }
};
