<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_suggestions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('center_id')->constrained()->cascadeOnDelete();
            // Responsable qui a validé ou rejeté la suggestion
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('blood_request_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('demand_forecast_id')->nullable()->constrained()->nullOnDelete();
            // message_alerte, risque_penurie
            $table->string('type', 30);
            $table->text('alert_text');
            $table->json('proposed_actions')->nullable();
            $table->string('priority', 20)->default('moyenne');
            // en_attente, validee, rejetee
            $table->string('status', 20)->default('en_attente');
            $table->timestamps();

            $table->index(['center_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_suggestions');
    }
};
