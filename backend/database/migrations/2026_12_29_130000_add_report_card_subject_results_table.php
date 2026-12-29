<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('report_cards', function (Blueprint $table): void {
            $table->unique(['student_id', 'term_id'], 'report_cards_student_term_unique');
            $table->enum('promotion_decision', ['promoted', 'repeated', 'conditional'])->nullable()->default(null)->change();
        });

        Schema::create('report_card_subjects', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('report_card_id')->constrained('report_cards')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->restrictOnDelete();
            $table->decimal('total_score', 7, 2);
            $table->decimal('maximum_score', 7, 2)->default(100);
            $table->decimal('percentage', 5, 2);
            $table->string('letter_grade', 10)->nullable();
            $table->decimal('grade_points', 4, 2)->nullable();
            $table->string('grade_status', 30)->default('ungraded');
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->unique(['report_card_id', 'subject_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_card_subjects');

        Schema::table('report_cards', function (Blueprint $table): void {
            $table->dropUnique('report_cards_student_term_unique');
            $table->enum('promotion_decision', ['promoted', 'repeated', 'conditional'])->default('promoted')->nullable(false)->change();
        });
    }
};
