<?php

namespace App\Enums;

enum BloodRequestStatus: string
{
    case Open = 'ouverte';
    case Fulfilled = 'satisfaite';
    case Expired = 'expiree';
    case Cancelled = 'annulee';
}
