<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReviewRequest extends FormRequest
{
    public const TAGS = [
        'Good quality',
        'True to size',
        'Looks like the photos',
        'Well packed',
        'Worth the price',
    ];

    public function rules(): array
    {
        $maxImage = config('shopatok.uploads.max_image_kb');

        return [
            'rating' => ['required', 'integer', 'between:1,5'],
            'body' => ['nullable', 'string', 'max:2000'],
            'tags' => ['sometimes', 'array', 'max:5'],
            'tags.*' => ['string', 'distinct', Rule::in(self::TAGS)],
            'is_anonymous' => ['sometimes', 'boolean'],
            'photos' => ['sometimes', 'array', 'max:3'],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', "max:{$maxImage}"],
        ];
    }
}
