<?php

namespace App\Http\Controllers\Api;

use App\Enums\BloodGroup;
use App\Http\Controllers\Controller;
use App\Http\Resources\StockResource;
use App\Models\Stock;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Stocks de sang du centre du responsable connecté (US3).
 */
class StockController extends Controller
{
    /**
     * Stocks de SON centre, dans l'ordre des groupes de la maquette (O+, O-, A+…).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $order = array_column(BloodGroup::cases(), 'value');

        $stocks = Stock::where('center_id', $request->user()->center_id)
            ->get()
            ->sortBy(fn (Stock $stock) => array_search($stock->blood_group->value, $order))
            ->values();

        return StockResource::collection($stocks);
    }

    /**
     * Met à jour la quantité (et éventuellement le seuil) d'un stock de son centre.
     */
    public function update(Request $request, Stock $stock): StockResource
    {
        abort_unless($stock->center_id === $request->user()->center_id, 403, 'Ce stock appartient à un autre centre.');

        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:0', 'max:100000'],
            'threshold' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ]);

        $stock->update($data);

        return new StockResource($stock);
    }
}
