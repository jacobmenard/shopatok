<?php

namespace App\Http\Controllers\Api\Seller;

use App\Http\Resources\UserResource;
use Illuminate\Http\Request;

class TourController extends SellerController
{
    /**
     * Mark the seller center walkthrough as seen, whether it was finished or skipped,
     * so it doesn't open on its own again. Repeat calls keep the first timestamp.
     */
    public function complete(Request $request): UserResource
    {
        $user = $request->user();

        if ($user->seller_tour_completed_at === null) {
            $user->forceFill(['seller_tour_completed_at' => now()])->save();
        }

        return new UserResource($user->load('shop'));
    }
}
