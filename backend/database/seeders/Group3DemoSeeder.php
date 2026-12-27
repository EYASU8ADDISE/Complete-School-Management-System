<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class Group3DemoSeeder extends Seeder
{
    public function run(): void
    {
        $schoolId = DB::table('schools')->insertGetId([
            'name' => 'Wachemo Model Secondary School',
            'code' => 'WMSS-01',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $yearId = DB::table('academic_years')->insertGetId([
            'school_id' => $schoolId,
            'name' => '2018 E.C. (2025/2026)',
            'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $termId = DB::table('terms')->insertGetId([
            'academic_year_id' => $yearId,
            'name' => 'Semester 1',
            'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $sectionId = DB::table('sections')->insertGetId([
            'school_id' => $schoolId,
            'grade_level' => 'Grade 10',
            'name' => '10A',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $staffId = DB::table('staff')->insertGetId([
            'school_id' => $schoolId,
            'employee_code' => 'TCH-101',
            'full_name' => 'Abebe Kebede',
            'department' => 'Natural Sciences',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $students = [
            ['admission_no' => 'STU-001', 'full_name' => 'Hana Tefera'],
            ['admission_no' => 'STU-002', 'full_name' => 'Dawit Bekele'],
            ['admission_no' => 'STU-003', 'full_name' => 'Selamawit Tadesse'],
            ['admission_no' => 'STU-004', 'full_name' => 'Yohannes Alemu'],
            ['admission_no' => 'STU-005', 'full_name' => 'Mekdes Girma'],
        ];

        foreach ($students as $student) {
            DB::table('students')->insert([
                'section_id' => $sectionId,
                'admission_no' => $student['admission_no'],
                'full_name' => $student['full_name'],
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        $subjectId = DB::table('subjects')->insertGetId([
            'school_id' => $schoolId,
            'name' => 'Mathematics',
            'code' => 'MATH-10',
            'grade_level' => 'Grade 10',
            'weekly_periods' => 5,
            'status' => 'approved',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        DB::table('teacher_assignments')->insert([
            'staff_id' => $staffId,
            'subject_id' => $subjectId,
            'section_id' => $sectionId,
            'term_id' => $termId,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}
