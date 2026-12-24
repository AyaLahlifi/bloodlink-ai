<?php

namespace App\Enums;

enum AiSuggestionStatus: string
{
    case Pending = 'en_attente';
    case Validated = 'validee';
    case Rejected = 'rejetee';
}
