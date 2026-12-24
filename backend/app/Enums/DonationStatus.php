<?php

namespace App\Enums;

enum DonationStatus: string
{
    case Recorded = 'enregistre';
    case Validated = 'valide';
}
