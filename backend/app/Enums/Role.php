<?php

namespace App\Enums;

enum Role: string
{
    case Donor = 'donneur';
    case Manager = 'responsable';
    case MedicalStaff = 'personnel_medical';
    case Admin = 'admin';
}
