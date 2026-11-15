<?php

namespace App\Http\Resources;

use App\Models\Stock;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Format JSON d'un stock envoyé à React.
 *
 * @mixin Stock
 */
class StockResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'blood_group' => $this->blood_group,
            'quantity' => $this->quantity,
            'threshold' => $this->threshold,
            'level' => $this->level(),
            'updated_at' => $this->updated_at,
        ];
    }
}
