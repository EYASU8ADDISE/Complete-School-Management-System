<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\ClassTimetableController;

Route::prefix('v1/group3')->group(function () {
    // Module 6: Daily Student Attendance
    Route::get('/students', [AttendanceController::class, 'getStudents']);
    Route::post('/attendances', [AttendanceController::class, 'storeAttendance']);

    // Module 1: Curriculum & Subject Management
    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy']);

    // Module 3: Class Timetable
    Route::get('/timetables', [ClassTimetableController::class, 'index']);
    Route::post('/timetables', [ClassTimetableController::class, 'store']);
    Route::delete('/timetables/{id}', [ClassTimetableController::class, 'destroy']);
});
