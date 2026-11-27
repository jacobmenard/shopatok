<?php

namespace App\Http\Requests;

use App\Enums\ProductStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Create (POST) or update (PATCH) a product with its variants and photos.
 * Variants with an id are updated, without an id are created, and any
 * existing variant missing from the list is removed.
 */
class ProductRequest extends FormRequest
{
    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $required = $creating ? 'required' : 'sometimes';
        $maxImage = config('shopatok.uploads.max_image_kb');

        return [
            'name' => [$required, 'string', 'max:120'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:5000'],
            'base_price_cents' => [$required, 'integer', 'min:100', 'max:10000000'],
            'sku' => ['nullable', 'string', 'max:64'],
            'status' => ['sometimes', Rule::enum(ProductStatus::class)],
            'low_stock_threshold' => ['sometimes', 'integer', 'min:0', 'max:1000'],

            'variants' => [$required, 'array', 'min:1', 'max:60'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.name' => ['required', 'string', 'max:80'],
            'variants.*.sku' => ['nullable', 'string', 'max:64'],
            'variants.*.price_cents' => ['nullable', 'integer', 'min:100', 'max:10000000'],
            'variants.*.stock' => ['required', 'integer', 'min:0', 'max:100000'],

            'images' => ['sometimes', 'array', 'max:8'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', "max:{$maxImage}"],
            'keep_image_ids' => ['sometimes', 'array'],
            'keep_image_ids.*' => ['nullable', 'integer'],
        ];
    }
}
