<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AttendanceController;

Route::prefix('v1/group3')->group(function () {
    Route::get('/students', [AttendanceController::class, 'getStudents']);
    Route::post('/attendances', [AttendanceController::class, 'storeAttendance']);
});
