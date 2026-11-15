<?php

namespace App\Enums;

enum AppointmentStatus: string
{
    case Pending = 'en_attente';
    case Confirmed = 'confirme';
    case Cancelled = 'annule';
    case Honored = 'honore';
}
