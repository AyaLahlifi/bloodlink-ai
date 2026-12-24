<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // alerte_besoin, confirmation_rdv, rappel_rdv, annulation_rdv
            $table->string('type', 30);
            $table->text('message');
            $table->foreignId('blood_request_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->cascadeOnDelete();
            $table->dateTime('read_at')->nullable();
            $table->timestamps();

            // Un donneur ne reçoit qu'une seule alerte par demande
            $table->unique(['user_id', 'blood_request_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
