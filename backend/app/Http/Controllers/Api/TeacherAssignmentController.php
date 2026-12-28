<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
class TeacherAssignmentController extends Controller
{
    public function index()
{
    return DB::table('teacher_assignments')->get();
}

public function store(Request $request)
{
    $data = $request->validate([
        'staff_id' => 'required|integer',
        'subject_id' => 'required|integer',
        'section_id' => 'required|integer',
        'term_id' => 'required|integer',
    ]);

    $taken = DB::table('teacher_assignments')
        ->where('subject_id', $data['subject_id'])
        ->where('section_id', $data['section_id'])
        ->where('term_id', $data['term_id'])
        ->exists();

    if ($taken) {
        return response()->json(['message' => 'Already assigned'], 422);
    }

    DB::table('teacher_assignments')->insert($data);
    return response()->json($data, 201);
}

public function destroy($id)
{
    DB::table('teacher_assignments')->where('id', $id)->delete();
    return response()->noContent();
}
}
