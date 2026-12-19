<?php

namespace App\Enums;

enum NotificationType: string
{
    case NeedAlert = 'alerte_besoin';
    // Donneur momentanément non éligible : on lui demande de prévenir ses proches du même groupe
    case NeedRelay = 'relais_besoin';
    case AppointmentConfirmation = 'confirmation_rdv';
    case AppointmentReminder = 'rappel_rdv';
    case AppointmentCancellation = 'annulation_rdv';
}
