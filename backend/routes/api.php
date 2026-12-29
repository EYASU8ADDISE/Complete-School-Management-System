<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\ExamScheduleController;

Route::prefix('v1/group3')->group(function () {
    // Module 6: Daily Student Attendance
    Route::get('/students', [AttendanceController::class, 'getStudents']);
    Route::post('/attendances', [AttendanceController::class, 'storeAttendance']);

    // Module 1: Curriculum & Subject Management
    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy']);

    // Module 4: Exam Schedule Management
    Route::get('/exam-schedules', [ExamScheduleController::class, 'index']);
    Route::post('/exam-schedules', [ExamScheduleController::class, 'store']);
    Route::delete('/exam-schedules/{id}', [ExamScheduleController::class, 'destroy']);
});
