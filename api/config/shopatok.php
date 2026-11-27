<?php

return [

    /*
    | Business timezone. Daily limits (posts per day) reset at midnight here.
    */
    'timezone' => env('SHOPATOK_TIMEZONE', 'Asia/Manila'),

    /*
    | Platform fee added to the customer price of every unit sold, in centavos.
    | ₱10.00 = 1000.
    */
    'platform_fee_cents' => (int) env('SHOPATOK_PLATFORM_FEE_CENTS', 1000),

    /*
    | How many feed posts a shop may publish per business day.
    */
    'daily_post_limit' => (int) env('SHOPATOK_DAILY_POST_LIMIT', 5),

    /*
    | Feed ranking: posts older than this many days drop out of the main feed,
    | and views older than the window no longer count toward the score.
    */
    'feed' => [
        'max_age_days' => 14,
        'view_window_days' => 7,
        'gravity' => 1.2,
    ],

    /*
    | Prefix for the code a rider shows at pickup.
    */
    'transaction_code_prefix' => 'PTK',

    'uploads' => [
        'disk' => env('SHOPATOK_UPLOAD_DISK', 'public'),
        'max_image_kb' => 5120,
        'max_video_kb' => 51200,
    ],

];
