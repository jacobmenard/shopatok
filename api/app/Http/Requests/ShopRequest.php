<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Used to open a shop (POST) and to update it (PATCH).
 */
class ShopRequest extends FormRequest
{
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';
        $maxImage = config('shopatok.uploads.max_image_kb');

        return [
            'name' => [$required, 'string', 'max:80'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:1000'],
            'street' => [$required, 'string', 'max:160'],
            'barangay' => [$required, 'string', 'max:80'],
            'city' => [$required, 'string', 'max:80'],
            'province' => [$required, 'string', 'max:80'],
            'zip' => ['nullable', 'string', 'max:10'],
            'landmark' => ['nullable', 'string', 'max:160'],
            'pickup_hours' => ['nullable', 'string', 'max:80'],
            'contact_mobile' => [$required, 'string', 'regex:/^(09|\+639)\d{9}$/'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', "max:{$maxImage}"],
            'banner' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', "max:{$maxImage}"],
        ];
    }
}
