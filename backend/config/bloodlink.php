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
];