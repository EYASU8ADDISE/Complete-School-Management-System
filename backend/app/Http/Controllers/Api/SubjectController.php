<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SubjectController extends Controller
{
    public function index()
    {
        $subjects = DB::table('subjects')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'subjects' => $subjects
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'code' => 'required|string|max:30',
            'grade_level' => 'required|string|max:30',
            'weekly_periods' => 'required|integer|min:1|max:20',
        ]);

        $id = DB::table('subjects')->insertGetId([
            'school_id' => 1,
            'name' => $validated['name'],
            'code' => strtoupper($validated['code']),
            'grade_level' => $validated['grade_level'],
            'weekly_periods' => $validated['weekly_periods'],
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'message' => 'Subject created successfully!',
            'id' => $id
        ], 201);
    }

    public function destroy($id)
    {
        DB::table('subjects')->where('id', $id)->delete();
        return response()->json(['message' => 'Subject deleted successfully!']);
    }
}
