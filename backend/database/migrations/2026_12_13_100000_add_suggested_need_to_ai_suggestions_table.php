<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Demande proposée par une suggestion « risque de pénurie » (US11) :
 * le formulaire « Publier un besoin » est pré-rempli avec ces valeurs quand le responsable valide.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_suggestions', function (Blueprint $table) {
            // Poches manquantes selon la prévision (null pour les messages d'alerte US8)
            $table->unsignedSmallInteger('suggested_quantity')->nullable()->after('priority');
            // 24h, 48h ou 72h selon le jour du risque
            $table->string('suggested_urgency', 3)->nullable()->after('suggested_quantity');
        });
    }

    public function down(): void
    {
        Schema::table('ai_suggestions', function (Blueprint $table) {
            $table->dropColumn(['suggested_quantity', 'suggested_urgency']);
        });
    }
};
