
<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\MarkController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\TeacherAssignmentController;
use App\Http\Controllers\Api\ClassTimetableController;

Route::prefix('v1/group3')->group(function () {

    // ==========================================
    // Module 6: Daily Student Attendance
    // ==========================================

    Route::get('/students', [AttendanceController::class, 'getStudents']);
    Route::post('/attendances', [AttendanceController::class, 'storeAttendance']);


    // ==========================================
    // Module 1: Curriculum & Subject Management
    // ==========================================

    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy']);

    // Module 3: Class Timetable
    Route::get('/timetables', [ClassTimetableController::class, 'index']);
    Route::post('/timetables', [ClassTimetableController::class, 'store']);
    Route::delete('/timetables/{id}', [ClassTimetableController::class, 'destroy']);

    // ==========================================
    // Member 7: Assessment & Marks Management
    // ==========================================

    // Get teacher assignments
    Route::get('/assignments', [MarkController::class, 'getAssignments']);

    // Assessment management
    Route::get('/assessments', [MarkController::class, 'getAssessments']);
    Route::post('/assessments', [MarkController::class, 'storeAssessment']);

    // Get students for a selected assessment
    Route::get(
        '/assessments/{assessmentId}/students',
        [MarkController::class, 'getStudentsForAssessment']
    );

    // Get saved marks for a selected assessment
    Route::get(
        '/assessments/{assessmentId}/marks',
        [MarkController::class, 'getMarksForAssessment']
    );

    // Save student marks
    Route::post('/marks', [MarkController::class, 'storeMarks']);

});
