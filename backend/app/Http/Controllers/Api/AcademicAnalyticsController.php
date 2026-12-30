<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AcademicAnalyticsController extends Controller
{
    /**
     * Get academic analytics and promotion statistics.
     */
    public function index(Request $request)
    {
        $request->validate([
            'term_id' => 'nullable|integer|exists:terms,id',
            'academic_year_id' => 'nullable|integer|exists:academic_years,id',
        ]);

        $query = DB::table('report_cards as rc')
            ->join('students as s', 'rc.student_id', '=', 's.id')
            ->join('sections as sec', 's.section_id', '=', 'sec.id')
            ->join('terms as t', 'rc.term_id', '=', 't.id');

        if ($request->filled('term_id')) {
            $query->where('rc.term_id', $request->term_id);
        }

        if ($request->filled('academic_year_id')) {
            $query->where(
                't.academic_year_id',
                $request->academic_year_id
            );
        }

        $total = (clone $query)->count('rc.id');

        $promoted = (clone $query)
            ->where('rc.promotion_decision', 'promoted')
            ->count('rc.id');

        $repeated = (clone $query)
            ->where('rc.promotion_decision', 'repeated')
            ->count('rc.id');

        $conditional = (clone $query)
            ->where('rc.promotion_decision', 'conditional')
            ->count('rc.id');

        $average = (clone $query)->avg('rc.average');

        $students = (clone $query)
            ->select(
                'rc.id',
                'rc.student_id',
                's.admission_no',
                's.full_name',
                'sec.name as section_name',
                'rc.total_score',
                'rc.average',
                'rc.rank',
                'rc.promotion_decision',
                'rc.remarks'
            )
            ->orderBy('sec.name')
            ->orderBy('s.full_name')
            ->get();

        return response()->json([
            'success' => true,
            'statistics' => [
                'total_students' => $total,
                'promoted' => $promoted,
                'repeated' => $repeated,
                'conditional' => $conditional,
                'average_score' => round($average ?? 0, 2),
            ],
            'students' => $students,
        ]);
    }
}