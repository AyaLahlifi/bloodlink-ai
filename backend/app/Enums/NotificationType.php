<?php

namespace App\Enums;

enum NotificationType: string
{
    case NeedAlert = 'alerte_besoin';
    case AppointmentConfirmation = 'confirmation_rdv';
    case AppointmentReminder = 'rappel_rdv';
    case AppointmentCancellation = 'annulation_rdv';
}
