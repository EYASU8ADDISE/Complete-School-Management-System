<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('grading_policies', function (Blueprint $table) {
            $table->unique(
                ['school_id', 'academic_year_id'],
                'grading_policies_school_academic_year_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('grading_policies', function (Blueprint $table) {
            $table->dropUnique('grading_policies_school_academic_year_unique');
        });
    }
};
