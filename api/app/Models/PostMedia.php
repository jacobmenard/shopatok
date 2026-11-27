<?php

namespace App\Models;

use App\Models\Concerns\ResolvesStorageUrls;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PostMedia extends Model
{
    use ResolvesStorageUrls;

    protected $table = 'post_media';

    protected $fillable = ['type', 'path', 'sort_order'];

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function url(): ?string
    {
        return $this->storageUrl($this->path);
    }
}
