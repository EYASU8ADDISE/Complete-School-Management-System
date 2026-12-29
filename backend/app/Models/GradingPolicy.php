<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GradingPolicy extends Model
{
    /**
     * The database table used by the model.
     *
     * @var string
     */
    protected $table = 'grading_policies';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'school_id',
        'academic_year_id',
        'min_passing_mark',
        'enable_ranking',
        'grade_scales',
    ];

    /**
     * The attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'school_id' => 'integer',
            'academic_year_id' => 'integer',
            'min_passing_mark' => 'decimal:2',
            'enable_ranking' => 'boolean',
            'grade_scales' => 'array',
        ];
    }
}
