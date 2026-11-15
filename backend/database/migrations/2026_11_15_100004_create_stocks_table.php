<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('center_id')->constrained()->cascadeOnDelete();
            $table->string('blood_group', 3);
            // Quantités en poches ; threshold = seuil sous lequel le stock est à surveiller
            $table->unsignedInteger('quantity')->default(0);
            $table->unsignedInteger('threshold')->default(10);
            $table->timestamps();

            $table->unique(['center_id', 'blood_group']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stocks');
    }
};
