<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactMessage extends Model
{
    public const STATUSES = ['new', 'read', 'resolved'];

    protected $fillable = [
        'name',
        'email',
        'message',
        'status',
    ];
}
