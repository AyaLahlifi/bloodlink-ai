<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],
    // Assistant IA de rédaction (US8) : API Gemini de Google, appelée uniquement depuis Laravel
    'ai' => [
        'key' => env('AI_API_KEY'),
        'model' => env('AI_MODEL', 'gemini-3.5-flash-lite'),
        'url' => env('AI_API_URL', 'https://generativelanguage.googleapis.com/v1beta'),
        'timeout' => env('AI_TIMEOUT', 15),
    ],


    // Service Python de prévision TimesFM (US11)
    'forecast' => [
        'url' => env('FORECAST_SERVICE_URL', 'http://127.0.0.1:8001'),
        'timeout' => env('FORECAST_SERVICE_TIMEOUT', 30),
    ],


];
