<?php

namespace App\Enums;

enum AiSuggestionType: string
{
    case AlertMessage = 'message_alerte';
    case ShortageRisk = 'risque_penurie';
}
