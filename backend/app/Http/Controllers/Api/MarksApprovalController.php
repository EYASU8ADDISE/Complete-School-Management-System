<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MarksApprovalController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->query('status');
        $query = DB::table('marks');

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $marks = $query->orderByDesc('id')->get();

        return response()->json([
            'status' => 'success',
            'data' => $marks,
        ]);
    }

    public function approveAndLock($id)
    {
        $mark = DB::table('marks')->where('id', $id)->first();

        if (!$mark) {
            return response()->json([
                'status' => 'error',
                'message' => 'Record not found.',
            ], 404);
        }

        DB::table('marks')
            ->where('id', $id)
            ->update([
                'status' => 'locked',
                'updated_at' => now(),
            ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Mark approved and locked.',
        ]);
    }

    public function bulkLock(Request $request)
    {
        $ids = $request->input('ids', []);

        if (empty($ids)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Select at least one mark.',
            ], 422);
        }

        DB::table('marks')
            ->whereIn('id', $ids)
            ->update([
                'status' => 'locked',
                'updated_at' => now(),
            ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Selected marks approved and locked.',
        ]);
    }

    public function reject($id)
    {
        $mark = DB::table('marks')->where('id', $id)->first();

        if (!$mark) {
            return response()->json([
                'status' => 'error',
                'message' => 'Record not found.',
            ], 404);
        }

        if ($mark->status === 'locked') {
            return response()->json([
                'status' => 'error',
                'message' => 'Locked marks cannot be returned.',
            ], 400);
        }

        DB::table('marks')
            ->where('id', $id)
            ->update([
                'status' => 'pending',
                'updated_at' => now(),
            ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Mark returned for moderation.',
        ]);
    }
}