<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('demand_forecasts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('center_id')->constrained()->cascadeOnDelete();
            $table->string('blood_group', 3);
            $table->date('target_date');
            $table->decimal('predicted_quantity', 8, 2);
            $table->dateTime('generated_at');
            $table->timestamps();

            // Une seule prévision par centre, groupe et jour (remplacée à chaque calcul)
            $table->unique(['center_id', 'blood_group', 'target_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('demand_forecasts');
    }
};
