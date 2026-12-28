<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Assignment::query();

        if ($request->filled('class_name') && $request->class_name !== 'All Classes') {
            $query->where('class_name', $request->class_name);
        }

        if ($request->filled('subject') && $request->subject !== 'All Subjects') {
            $query->where('subject', $request->subject);
        }

        if ($request->filled('status') && $request->status !== 'All Statuses') {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%")
                  ->orWhere('class_name', 'like', "%{$search}%");
            });
        }

        $assignments = $query->orderByDesc('id')->get();

        $stats = [
            'total'     => Assignment::count(),
            'active'    => Assignment::where('status', 'Active')->count(),
            'due_soon'  => Assignment::dueSoon()->count(),
            'completed' => Assignment::where('status', 'Completed')->count(),
        ];

        return response()->json([
            'stats' => $stats,
            'data'  => $assignments,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'class_name'  => ['required', 'string', 'max:100'],
            'subject'     => ['required', 'string', 'max:100'],
            'type'        => ['required', 'in:Homework,Assignment,Quiz'],
            'due_date'    => ['required', 'date'],
        ]);

        $assignment = Assignment::create([
            ...$validated,
            'assigned_date' => now()->toDateString(),
            'status'        => 'Active',
            'created_by'    => $request->user()?->id,
        ]);

        return response()->json([
            'message' => 'Homework created successfully.',
            'data'    => $assignment,
        ], 201);
    }

    public function show(Assignment $assignment): JsonResponse
    {
        return response()->json(['data' => $assignment]);
    }

    public function update(Request $request, Assignment $assignment): JsonResponse
    {
        $validated = $request->validate([
            'title'       => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'required', 'string'],
            'class_name'  => ['sometimes', 'required', 'string', 'max:100'],
            'subject'     => ['sometimes', 'required', 'string', 'max:100'],
            'type'        => ['sometimes', 'required', 'in:Homework,Assignment,Quiz'],
            'due_date'    => ['sometimes', 'required', 'date'],
            'status'      => ['sometimes', 'required', 'in:Active,Completed'],
        ]);

        $assignment->update($validated);

        return response()->json([
            'message' => 'Homework updated successfully.',
            'data'    => $assignment->fresh(),
        ]);
    }

    public function destroy(Assignment $assignment): JsonResponse
    {
        $assignment->delete();

        return response()->json([
            'message' => 'Homework deleted successfully.',
        ]);
    }
}
