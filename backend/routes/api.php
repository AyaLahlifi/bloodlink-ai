<?php

use App\Http\Controllers\Api\CenterCampaignController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\EligibilityController;
use App\Http\Controllers\Api\NeedController;
use App\Http\Controllers\Api\PasswordController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\SlotController;
use App\Http\Controllers\Api\CenterAppointmentController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\AiSuggestionController;
use App\Http\Controllers\Api\ForecastController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\CenterSlotController;
use App\Http\Controllers\Api\CenterController;
// Toutes ces routes sont préfixées par /api (voir docs/API.md).

// Routes publiques
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1'); // 5 inscriptions par minute et par adresse IP
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
// Mot de passe oublié : demande du lien, puis nouveau mot de passe avec le jeton reçu par e-mail
Route::post('/forgot-password', [PasswordController::class, 'forgot'])->middleware('throttle:5,1');
Route::post('/reset-password', [PasswordController::class, 'reset'])->middleware('throttle:10,1');
Route::get('/needs', [NeedController::class, 'index']);
// Campagnes de collecte en cours ou à venir (US2)
Route::get('/campaigns', [CampaignController::class, 'index']);
// Liste des villes du Maroc pour l'inscription et le profil                    // ← NOUVEAU
Route::get('/cities', fn () => response()->json(config('bloodlink.cities')));   // ← NOUVEAU

// Routes réservées aux utilisateurs connectés (jeton Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [ProfileController::class, 'update']);
    // Changer son mot de passe (paramètres du compte)
    Route::put('/me/password', [PasswordController::class, 'update'])->middleware('throttle:5,1');
    Route::post('/logout', [AuthController::class, 'logout']);
    // Liste des centres pour les listes déroulantes (tout utilisateur connecté)
    Route::get('/centers', [CenterController::class, 'index']);

    // Responsable de centre : stocks et demandes de SON centre
    Route::middleware('role:responsable')->group(function () {
        Route::get('/stocks', [StockController::class, 'index']);
        Route::put('/stocks/{stock}', [StockController::class, 'update']);
        Route::get('/needs/eligible-donors/count', [NeedController::class, 'eligibleDonorsCount']);
        Route::post('/needs', [NeedController::class, 'store']);
        Route::patch('/needs/{bloodRequest}', [NeedController::class, 'update']);
        // Créneaux de SON centre (T3)
        Route::get('/center/slots', [CenterSlotController::class, 'index']);
        Route::post('/slots', [CenterSlotController::class, 'store']);
        Route::patch('/slots/{slot}', [CenterSlotController::class, 'update']);
        Route::delete('/slots/{slot}', [CenterSlotController::class, 'destroy']);
        // Campagnes de SON centre (T5)
        Route::get('/center/campaigns', [CenterCampaignController::class, 'index']);
        Route::post('/campaigns', [CenterCampaignController::class, 'store']);
        Route::patch('/campaigns/{campaign}', [CenterCampaignController::class, 'update']);
        Route::delete('/campaigns/{campaign}', [CenterCampaignController::class, 'destroy']); 
        Route::get('/dashboard', [DashboardController::class, 'show']); 
        Route::get('/forecasts', [ForecastController::class, 'index']);
        Route::post('/forecasts/refresh', [ForecastController::class, 'refresh']);
        Route::get('/ai/suggestions', [AiSuggestionController::class, 'index']);
        Route::patch('/ai/suggestions/{aiSuggestion}', [AiSuggestionController::class, 'update']);
        // 10 générations par minute et par compte : protège le quota gratuit de l'API
        Route::post('/ai/suggestions', [AiSuggestionController::class, 'store'])->middleware('throttle:10,1');
    });
    
    // Responsable et personnel médical : rendez-vous de LEUR centre
    Route::middleware('role:responsable,personnel_medical')->group(function () {
        Route::get('/appointments', [CenterAppointmentController::class, 'index']);
        Route::patch('/appointments/{appointment}', [CenterAppointmentController::class, 'update']);
        // US10 : le don fait pendant le RDV → RDV « honore » + une poche dans le stock
        Route::post('/donations', [DonationController::class, 'store']);
    });
    // Donneur
    Route::middleware('role:donneur')->group(function () {
        Route::get('/my/eligibility', [EligibilityController::class, 'show']);
        Route::get('/my/notifications', [NotificationController::class, 'index']);
        Route::patch('/my/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
        Route::patch('/my/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
        Route::get('/slots', [SlotController::class, 'index']);
        Route::get('/my/appointments', [AppointmentController::class, 'mine']);
        Route::get('/my/donations', [DonationController::class, 'mine']);
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::patch('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel']); 
    });

    // Admin
    Route::middleware('role:admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
        Route::post('/centers', [CenterController::class, 'store']);
    });

});