<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\GradingController;
use App\Http\Controllers\Api\SubjectController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/group3')->group(function () {
    // Module 6: Daily Student Attendance
    Route::get('/students', [AttendanceController::class, 'getStudents']);
    Route::post('/attendances', [AttendanceController::class, 'storeAttendance']);

    // Module 1: Curriculum & Subject Management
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
});
<?php

use App\Http\Controllers\Api\MarksApprovalController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/group3')->group(function () {
    Route::get('/marks-approval', [MarksApprovalController::class, 'index']);
    Route::post('/marks-approval/{id}/lock', [MarksApprovalController::class, 'approveAndLock']);
    Route::post('/marks-approval/bulk-lock', [MarksApprovalController::class, 'bulkLock']);
    Route::post('/marks-approval/{id}/reject', [MarksApprovalController::class, 'reject']);
});