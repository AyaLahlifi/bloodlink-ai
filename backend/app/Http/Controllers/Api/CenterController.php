<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Center;
use Illuminate\Http\JsonResponse;

/**
 * Centres de transfusion : liste pour les listes déroulantes
 * (ex. l'admin rattache un responsable à un centre, US9).
 */
class CenterController extends Controller
{
    public function index(): JsonResponse
    {
        $centers = Center::orderBy('city')
            ->orderBy('name')
            ->get(['id', 'name', 'city']);

        return response()->json($centers);
    }
}