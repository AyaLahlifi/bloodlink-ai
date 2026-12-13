<?php

/*
 * Paramètres métier de BloodLink.
 * Voir docs/eligibilite-notifications.md (US12).
 */
return [
    // Villes proposées à l'inscription et dans le profil (GET /api/cities), par ordre alphabétique
    'cities' => [
        'Agadir', 'Al Hoceïma', 'Azilal', 'Béni Mellal', 'Berkane', 'Berrechid', 'Casablanca',
        'Chefchaouen', 'Dakhla', 'El Jadida', 'Errachidia', 'Essaouira', 'Fès', 'Guelmim', 'Ifrane',
        'Kénitra', 'Khémisset', 'Khouribga', 'Ksar El Kébir', 'Laâyoune', 'Larache', 'Marrakech',
        'Meknès', 'Mohammedia', 'Nador', 'Ouarzazate', 'Oujda', 'Rabat', 'Safi', 'Salé', 'Settat',
        'Sidi Kacem', 'Sidi Slimane', 'Tanger', 'Taourirt', 'Taroudant', 'Taza', 'Témara', 'Tétouan',
        'Tiznit',
    ],

    'eligibility' => [
        // Valeurs de DÉMONSTRATION : à faire valider par un professionnel avant tout usage réel
        'min_days_between_donations' => ['M' => 56, 'F' => 84],
        'min_age' => 18,
        'max_age' => 65,
        'same_city_only' => true,
        // 'exact' = même groupe uniquement ; 'compatible' = utilise la table ci-dessous
        'matching' => 'exact',
        'compatible_donors' => [
            'O-' => ['O-'],                  'O+' => ['O+', 'O-'],
            'A-' => ['A-', 'O-'],            'A+' => ['A+', 'A-', 'O+', 'O-'],
            'B-' => ['B-', 'O-'],            'B+' => ['B+', 'B-', 'O+', 'O-'],
            'AB-' => ['AB-', 'A-', 'B-', 'O-'],
            'AB+' => ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
        ],
    ],

    // Durée de vie d'un jeton de connexion, en heures, selon le rôle (principe du moindre privilège :
    // plus un compte a de droits, plus sa session est courte). Le maximum global reste SANCTUM_EXPIRATION.
    'token_lifetime_hours' => [
        'donneur' => 24 * 7,           // 7 jours : il ne voit que ses propres données
        'responsable' => 8,            // une journée de travail
        'personnel_medical' => 8,
        'admin' => 8,
    ],

    // Adresse du front React : le lien de l'e-mail « mot de passe oublié » pointe vers cette adresse
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
