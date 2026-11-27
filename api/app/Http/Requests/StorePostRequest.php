<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePostRequest extends FormRequest
{
    public function rules(): array
    {
        $maxVideo = config('shopatok.uploads.max_video_kb');

        return [
            'caption' => ['required', 'string', 'max:500'],
            'media' => ['required', 'array', 'min:1', 'max:10'],
            'media.*' => ['file', 'mimes:jpg,jpeg,png,webp,mp4', "max:{$maxVideo}"],
            'product_ids' => ['sometimes', 'array', 'max:10'],
            'product_ids.*' => ['integer', 'distinct'],
        ];
    }
}
