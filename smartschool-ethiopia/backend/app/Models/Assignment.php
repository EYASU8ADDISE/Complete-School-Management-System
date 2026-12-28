<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Assignment extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'class_name',
        'subject',
        'type',
        'assigned_date',
        'due_date',
        'status',
        'created_by',
    ];

    protected $casts = [
        'assigned_date' => 'date:Y-m-d',
        'due_date'      => 'date:Y-m-d',
    ];

    public function scopeDueSoon($query)
    {
        $today = now()->toDateString();
        $threeDaysLater = now()->addDays(3)->toDateString();

        return $query->where('status', 'Active')
            ->whereBetween('due_date', [$today, $threeDaysLater]);
    }
}
