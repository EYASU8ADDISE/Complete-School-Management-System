<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Module 10: Class Ranking (Henok)
 *
 * Ranks students inside one section for one term using the
 * average stored in report_cards. Highest average = rank 1.
 * Students with the same average share the same rank.
 */
class ClassRankingController extends Controller
{
    // Sections and terms for the dropdowns on the page
    public function options()
    {
        return response()->json([
            'sections' => DB::table('sections')
                ->select('id', 'grade_level', 'name')
                ->orderBy('grade_level')->orderBy('name')->get(),
            'terms' => DB::table('terms')
                ->select('id', 'name', 'is_active')
                ->orderBy('id')->get(),
        ]);
    }

    // GET /class-ranking?section_id=1&term_id=1
    public function index(Request $request)
    {
        $validated = $request->validate([
            'section_id' => 'required|integer|exists:sections,id',
            'term_id'    => 'required|integer|exists:terms,id',
        ]);

        $rows = $this->rankedRows($validated['section_id'], $validated['term_id']);

        return response()->json([
            'section_id' => (int) $validated['section_id'],
            'term_id'    => (int) $validated['term_id'],
            'total_students' => count($rows),
            'rankings'   => $rows,
        ]);
    }

    // POST /class-ranking/calculate  { section_id, term_id }
    // Calculates the ranks and saves them into report_cards.rank
    public function calculate(Request $request)
    {
        $validated = $request->validate([
            'section_id' => 'required|integer|exists:sections,id',
            'term_id'    => 'required|integer|exists:terms,id',
        ]);

        $rows = $this->rankedRows($validated['section_id'], $validated['term_id']);

        if (count($rows) === 0) {
            return response()->json([
                'message' => 'No report cards found for this section and term. Report cards must be created first (Module 9).',
                'rankings' => [],
            ], 422);
        }

        DB::transaction(function () use ($rows) {
            foreach ($rows as $row) {
                DB::table('report_cards')
                    ->where('id', $row['report_card_id'])
                    ->update(['rank' => $row['rank'], 'updated_at' => now()]);
            }
        });

        return response()->json([
            'message'  => 'Class ranking calculated and saved successfully!',
            'rankings' => $rows,
        ]);
    }

    /**
     * Report cards of one section + term, ordered by average (highest first),
     * with a rank added. Equal averages share one rank (1, 2, 2, 4 ...).
     */
    private function rankedRows(int $sectionId, int $termId): array
    {
        $cards = DB::table('report_cards')
            ->join('students', 'students.id', '=', 'report_cards.student_id')
            ->where('students.section_id', $sectionId)
            ->where('report_cards.term_id', $termId)
            ->select(
                'report_cards.id as report_card_id',
                'students.id as student_id',
                'students.admission_no',
                'students.full_name',
                'report_cards.total_score',
                'report_cards.average',
                'report_cards.rank as saved_rank'
            )
            ->orderByDesc('report_cards.average')
            ->orderByDesc('report_cards.total_score')
            ->orderBy('students.full_name')
            ->get();

        $rows = [];
        $rank = 0;
        $previousAverage = null;

        foreach ($cards as $position => $card) {
            // New rank only when the average changes; ties keep the same rank
            if ($previousAverage === null || (float) $card->average !== (float) $previousAverage) {
                $rank = $position + 1;
                $previousAverage = $card->average;
            }

            $rows[] = [
                'rank'           => $rank,
                'report_card_id' => $card->report_card_id,
                'student_id'     => $card->student_id,
                'admission_no'   => $card->admission_no,
                'full_name'      => $card->full_name,
                'total_score'    => (float) $card->total_score,
                'average'        => (float) $card->average,
                'saved_rank'     => $card->saved_rank,
            ];
        }

        return $rows;
    }
}
