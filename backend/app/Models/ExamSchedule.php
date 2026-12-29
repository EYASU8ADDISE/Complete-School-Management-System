<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ExamSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'subject_id',
        'exam_title',
        'exam_date',
        'start_time',
        'end_time',
        'room',
    ];

    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }
}
