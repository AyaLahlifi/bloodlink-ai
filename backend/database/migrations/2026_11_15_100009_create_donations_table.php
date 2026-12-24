<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donations', function (Blueprint $table) {
            $table->id();
            // Le donneur
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('center_id')->constrained()->cascadeOnDelete();
            // Un rendez-vous aboutit à un don au plus
            $table->foreignId('appointment_id')->nullable()->unique()->constrained()->nullOnDelete();
            // Personnel médical qui a validé le don
            $table->foreignId('validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('blood_group', 3);
            $table->unsignedInteger('volume_ml')->default(450);
            // enregistre, valide
            $table->string('status', 20)->default('enregistre');
            // Indexé : sert à retrouver le dernier don (éligibilité)
            $table->date('donated_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donations');
    }
};
