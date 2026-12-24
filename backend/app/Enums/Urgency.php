<?php

namespace App\Enums;

enum Urgency: string
{
    case Hours24 = '24h';
    case Hours48 = '48h';
    case Hours72 = '72h';

    /**
     * Nombre d'heures laissées pour répondre à la demande.
     */
    public function hours(): int
    {
        return (int) $this->value;
    }
}
