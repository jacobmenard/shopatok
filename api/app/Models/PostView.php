<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PostView extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['post_id', 'viewer_key', 'viewed_on'];

    protected function casts(): array
    {
        return ['viewed_on' => 'date'];
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }
}
