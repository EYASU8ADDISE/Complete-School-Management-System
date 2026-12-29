
<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\ReportCardController;
use App\Http\Controllers\Api\GradingController;
use App\Http\Controllers\Api\SubjectController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\MarkController;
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
    // Module 2: Teacher Assignment
    Route::get('/teacher-assignments', [TeacherAssignmentController::class, 'index']);
    Route::post('/teacher-assignments', [TeacherAssignmentController::class, 'store']);
    Route::delete('/teacher-assignments/{id}', [TeacherAssignmentController::class, 'destroy']);

    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy']);

    // Module 5: Grading Management
    Route::get('/grading-policies/options', [GradingController::class, 'options']);
    Route::get('/grading-policies', [GradingController::class, 'index']);
    Route::post('/grading-policies', [GradingController::class, 'store']);
    Route::get('/grading-policies/{id}', [GradingController::class, 'show']);
    Route::post('/grading-policies/{id}/calculate', [GradingController::class, 'calculate']);
    Route::put('/grading-policies/{id}', [GradingController::class, 'update']);
    Route::delete('/grading-policies/{id}', [GradingController::class, 'destroy']);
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

    // Module 10: Report cards and transcripts
    Route::get('/report-cards', [ReportCardController::class, 'index']);
    Route::post('/report-cards/generate', [ReportCardController::class, 'generate']);
    Route::get('/report-cards/{reportCard}', [ReportCardController::class, 'show'])->whereNumber('reportCard');
    Route::get('/students/{student}/transcript', [ReportCardController::class, 'transcript'])->whereNumber('student');

});

use App\Http\Controllers\Api\MarksApprovalController;


Route::prefix('v1/group3')->group(function () {
    Route::get('/marks-approval', [MarksApprovalController::class, 'index']);
    Route::post('/marks-approval/{id}/lock', [MarksApprovalController::class, 'approveAndLock']);
    Route::post('/marks-approval/bulk-lock', [MarksApprovalController::class, 'bulkLock']);
    Route::post('/marks-approval/{id}/reject', [MarksApprovalController::class, 'reject']);
});