<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\NeedController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Toutes ces routes sont préfixées par /api (voir docs/API.md).

// Routes publiques
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/needs', [NeedController::class, 'index']);

// Routes réservées aux utilisateurs connectés (jeton Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [ProfileController::class, 'update']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Responsable de centre : stocks et demandes de SON centre
    Route::middleware('role:responsable')->group(function () {
        Route::get('/stocks', [StockController::class, 'index']);
        Route::put('/stocks/{stock}', [StockController::class, 'update']);
        Route::post('/needs', [NeedController::class, 'store']);
        Route::patch('/needs/{bloodRequest}', [NeedController::class, 'update']);
    });

    // Admin
    Route::middleware('role:admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
    });
});
