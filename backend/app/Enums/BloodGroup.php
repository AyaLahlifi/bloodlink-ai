<?php

namespace App\Enums;

enum BloodGroup: string
{
    case OPositive = 'O+';
    case ONegative = 'O-';
    case APositive = 'A+';
    case ANegative = 'A-';
    case BPositive = 'B+';
    case BNegative = 'B-';
    case AbPositive = 'AB+';
    case AbNegative = 'AB-';
}
